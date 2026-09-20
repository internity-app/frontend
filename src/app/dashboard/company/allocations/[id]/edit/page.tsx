"use client";

import React, { useEffect, use, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAllocationSchema, CompanyAllocationInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Save, UserCheck, Calendar, ShieldAlert, User, AlertCircle, RefreshCw } from "lucide-react";
import { CompanyBranch, WorkSchedule, CompanySupervisor } from "@/types";
import { useUpdateCompanyAllocationMutation } from "@/hooks/mutations/company/allocationsMutations";
import { useCompanyBranchesQuery } from "@/hooks/queries/company/branchesQueries";
import { useCompanyStaffsQuery } from "@/hooks/queries/company/supervisorsQueries";
import { useCompanyShiftsQuery } from "@/hooks/queries/company/workSchedulesQueries";
import { usePlacementDetailQuery } from '@/hooks/queries/school/placementsQueries';

export default function EditAllocationPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const placementId = resolvedParams.id ? Number(resolvedParams.id) : null;

  const { hasPermission, hasRoleType, user, isLoading: authLoading } = useAuthStore();

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : user?.company_id ||
      user?.profile?.company_id ||
      user?.company_supervisor?.company_id ||
      undefined;

  const canUpdate = hasPermission("mentor-allocations:update");
  const updateAllocationMutation = useUpdateCompanyAllocationMutation();


  const { data: placement, isLoading: placementLoading } = usePlacementDetailQuery(placementId, !authLoading && Boolean(companyId));
  const { data: branchesData, isLoading: branchesLoading } = useCompanyBranchesQuery({ company_id: companyId }, !authLoading && Boolean(companyId));
  const { data: supervisorsData, isLoading: supervisorsLoading } = useCompanyStaffsQuery({ company_id: companyId }, !authLoading && Boolean(companyId));
  const branches = useMemo(() => branchesData?.data || [], [branchesData]);
  const supervisors = useMemo(() => supervisorsData?.data || [], [supervisorsData]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyAllocationInput>({
    resolver: zodResolver(companyAllocationSchema),
    defaultValues: {
      company_branch_id: Number(placement?.company_branch_id ?? placement?.company_branch?.id ?? 0),
      company_supervisor_id: Number(placement?.company_supervisor_id ?? placement?.company_supervisor?.id ?? 0),
      default_work_schedule_id: Number(placement?.default_work_schedule_id ?? placement?.default_work_schedule?.id ?? 0),
      status: "Active",
      status_reason: "Alokasi penempatan cabang dan pembimbing lapangan selesai dikonfigurasi.",
    },
  });

  const branchId = useWatch({ control, name: "company_branch_id" });

  useEffect(() => {
    if (placement) {
      const resolvedBranchId = placement.company_branch_id ?? placement.company_branch?.id;
      const resolvedSupervisorId = placement.company_supervisor_id ?? placement.company_supervisor?.id;
      const resolvedScheduleId = placement.default_work_schedule_id ?? placement.default_work_schedule?.id;

      if (resolvedBranchId) setValue("company_branch_id", Number(resolvedBranchId));
      if (resolvedSupervisorId) setValue("company_supervisor_id", Number(resolvedSupervisorId));
      if (resolvedScheduleId) setValue("default_work_schedule_id", Number(resolvedScheduleId));
    }
  }, [placement, setValue]);

  const { data: schedulesData, isLoading: schedulesLoading } = useCompanyShiftsQuery({ per_page: 50, company_id: companyId }, !authLoading && Boolean(companyId));
  const schedules = useMemo(() => schedulesData?.data || [], [schedulesData]);

  const filteredSupervisors = useMemo(() => {
    return supervisors.filter((s: CompanySupervisor) => {
      if (!branchId || Number(branchId) === 0) return true;
      const bList = s.company_branches || [];
      return bList.length === 0 || bList.some((b) => Number(b.id) === Number(branchId));
    });
  }, [supervisors, branchId]);

  const filteredSchedules = useMemo(() => {
    return schedules.filter((s: WorkSchedule) => Number(s.company_branch_id) === Number(branchId));
  }, [schedules, branchId]);

  const isLoaded = Boolean(placement);
  const isPending = placement?.status === "Pending";
  const supervisorId = useWatch({ control, name: "company_supervisor_id" });
  const scheduleId = useWatch({ control, name: "default_work_schedule_id" });

  useEffect(() => {
    if (!isLoaded || isPending) return;
    if (!branchesLoading && branches.length > 0 && (!branchId || Number(branchId) === 0)) {
      setValue("company_branch_id", Number(branches[0].id));
    }
  }, [branches, branchesLoading, branchId, setValue, isLoaded, isPending]);

  const isSupervisorInFiltered = useMemo(() => {
    return filteredSupervisors.some((s) => Number(s.id) === Number(supervisorId));
  }, [filteredSupervisors, supervisorId]);

  useEffect(() => {
    if (!isLoaded || isPending) return;
    if (!supervisorsLoading && filteredSupervisors.length > 0 && (!supervisorId || Number(supervisorId) === 0 || !isSupervisorInFiltered)) {
      setValue("company_supervisor_id", Number(filteredSupervisors[0].id));
    }
  }, [filteredSupervisors, supervisorsLoading, supervisorId, isSupervisorInFiltered, setValue, isLoaded, isPending]);

  const isScheduleInFiltered = useMemo(() => {
    return filteredSchedules.some((s) => Number(s.id) === Number(scheduleId));
  }, [filteredSchedules, scheduleId]);

  useEffect(() => {
    if (!isLoaded || isPending) return;
    if (!schedulesLoading && filteredSchedules.length > 0 && (!scheduleId || Number(scheduleId) === 0 || !isScheduleInFiltered)) {
      setValue("default_work_schedule_id", Number(filteredSchedules[0].id));
    }
  }, [filteredSchedules, schedulesLoading, scheduleId, isScheduleInFiltered, setValue, isLoaded, isPending]);

  const isDataLoading = placementLoading || branchesLoading || supervisorsLoading || schedulesLoading;

  const onSubmit = async (data: CompanyAllocationInput) => {
    if (!companyId || !placementId || !placement) return;

    try {
      const payload = {
        company_branch_id: Number(data.company_branch_id),
        company_supervisor_id: Number(data.company_supervisor_id),
        default_work_schedule_id: Number(data.default_work_schedule_id),
        status: data.status || "Active",
        status_reason: data.status_reason || "Alokasi penempatan cabang dan pembimbing lapangan selesai dikonfigurasi.",
      };

      await updateAllocationMutation.mutateAsync({
        id: placementId,
        payload,
      });

      router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations");
    } catch {
      // Error handled by global interceptor
    }
  };

  if (isDataLoading || authLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-slate-500" />
        <span className="text-xs font-medium">Memuat data alokasi siswa...</span>
      </div>
    );
  }

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/allocations">
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy-internity">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button variant="teal-internity" size="sm" onClick={() => router.push("/dashboard/school/companies")}>
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/allocations">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Alokasikan Cabang & Pembimbing"
          subtitle="Konfigurasi lokasi kantor cabang, mentor industri, dan shift jam kerja harian untuk siswa PKL."
          backUrl={isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations"}
          icon={UserCheck}
        />

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 shadow-sm w-full">
          <div className="flex items-center gap-2 mb-4">
            <User className="text-teal-internity" size={20} />
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
              Informasi Penempatan Siswa
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm text-navy-internity">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Nama Siswa</span>
              <span className="text-navy-internity font-bold text-base block">{placement?.student?.full_name || "-"}</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Nomor Induk Siswa (NIS)</span>
              <span className="text-navy-internity font-mono block">{placement?.student?.student_number || "-"}</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Periode PKL</span>
              <span className="text-navy-internity block">{placement?.internship_period?.name || "-"}</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Durasi Rencana Magang</span>
              <span className="text-navy-internity flex items-center gap-1.5">
                <Calendar size={14} className="text-slate-500" />
                {placement?.start_date} s/d {placement?.end_date}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm w-full">
          <div className="border-b border-slate-200 pb-3 flex items-center gap-2 mb-6">
            <UserCheck size={18} className="text-navy-internity" />
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
              Konfigurasi Cabang, Pembimbing, & Shift
            </h3>
          </div>

          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                id="branchId"
                label="Pilih Kantor Cabang Penugasan *"
                {...register("company_branch_id")}
                error={errors.company_branch_id?.message}
                options={[{ value: 0, label: "-- Pilih Kantor Cabang --" }, ...branches.map((b: CompanyBranch) => ({ value: Number(b.id), label: b.name }))]}
              />

              <Select
                id="supervisorId"
                label="Pilih Pembimbing Lapangan (Staf Industri) *"
                {...register("company_supervisor_id")}
                error={errors.company_supervisor_id?.message}
                options={[
                  { value: 0, label: !branchId || branchId === 0 ? "-- Pilih kantor cabang terlebih dahulu --" : "-- Pilih Pembimbing Lapangan --" },
                  ...filteredSupervisors.map((s: CompanySupervisor) => ({
                    value: Number(s.id),
                    label: `${s.full_name || s.username || "Staf"} (${s.position || "Pembimbing"})`,
                  })),
                ]}
                disabled={!branchId || branchId === 0}
              />

              <div className="sm:col-span-2">
                <Select
                  id="scheduleId"
                  label="Pilih Shift / Jadwal Kerja *"
                  {...register("default_work_schedule_id")}
                  error={errors.default_work_schedule_id?.message}
                  options={[
                    { value: 0, label: !branchId || branchId === 0 ? "-- Pilih kantor cabang terlebih dahulu --" : "-- Pilih Shift Kerja --" },
                    ...filteredSchedules.map((s: WorkSchedule) => {
                      const checkInTime = s.work_start_time ? s.work_start_time.substring(0, 5) : "";
                      const checkOutTime = s.work_end_time ? s.work_end_time.substring(0, 5) : "";
                      return { value: Number(s.id), label: `${s.name} (${checkInTime} - ${checkOutTime})` };
                    }),
                  ]}
                  disabled={!branchId || branchId === 0}
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
              <p className="text-sm text-slate-500 flex items-center gap-1.5">
                <AlertCircle size={16} className="text-slate-500" />
                Menyimpan alokasi akan memindahkan status siswa menjadi Aktif PKL.
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations")}
                  disabled={updateAllocationMutation.isPending}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="teal-internity"
                  className="flex items-center gap-1.5 cursor-pointer"
                  isLoading={updateAllocationMutation.isPending}
                >
                  <Save size={14} />
                  Simpan Alokasi
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
