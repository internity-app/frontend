"use client";

import React, { useEffect, useState, useRef } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAllocationSchema, CompanyAllocationInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { placementService, companyService } from "@/services";
import { Save, UserCheck, Calendar, ShieldAlert, User, AlertCircle } from "lucide-react";
import { Company, CompanyBranch, InternshipPlacement, WorkSchedule, User as UserType } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function EditAllocationPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const placementId = params?.id ? Number(params.id) : null;
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : user?.profile?.company_id;

  const [placement, setPlacement] = useState<InternshipPlacement | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(true);

  const canUpdate = hasPermission("mentor-allocations:update");

  useEffect(() => {
    setHeaderTitle("Alokasi Siswa > Edit Alokasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [companyDetail, setCompanyDetail] = useState<Company | null>(null);
  const [activeAllocationsCount, setActiveAllocationsCount] = useState(0);
  const [branches, setBranches] = useState<CompanyBranch[]>([]);
  const [supervisors, setSupervisors] = useState<UserType[]>([]);
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [isMetadataLoading, setIsMetadataLoading] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CompanyAllocationInput>({
    resolver: zodResolver(companyAllocationSchema),
    defaultValues: {
      placement_id: placementId ? String(placementId) : "",
      branch_id: "",
      company_supervisor_id: "",
      work_schedule_id: "",
    },
  });

  const branchId = watch("branch_id");

  useEffect(() => {
    const fetchPlacementDetail = async () => {
      if (!placementId) return;
      try {
        const res = await placementService.getPlacementById(placementId);
        const data = res.data?.data || res.data;
        setPlacement(data);
        setValue("placement_id", String(placementId));

        const resolvedBranchId = data.company_branch_id ?? data.company_branch?.id;
        const resolvedSupervisorId = data.company_supervisor_id ?? data.company_supervisor?.id;
        const resolvedScheduleId = (data as unknown as Record<string, unknown>).default_work_schedule_id ?? ((data as unknown as Record<string, unknown>).default_work_schedule as Record<string, unknown> | undefined)?.id;

        setValue("branch_id", resolvedBranchId ? String(resolvedBranchId) : "");
        setValue("company_supervisor_id", resolvedSupervisorId ? String(resolvedSupervisorId) : "");
        setValue("work_schedule_id", resolvedScheduleId ? String(resolvedScheduleId) : "");
      } catch (err: unknown) {
        console.error(err);
        toast.error(getErrorMessage(err));
      } finally {
        setIsDataLoading(false);
      }
    };

    if (!authLoading && companyId) {
      fetchPlacementDetail();
    }
  }, [placementId, authLoading, companyId, setValue]);

  useEffect(() => {
    if (authLoading || !companyId) return;
    let isMounted = true;
    const fetchMetadata = async () => {
      try {
        setIsMetadataLoading(true);
        const [detailRes, activeAllocRes, branchesRes, supervisorsRes] = await Promise.all([
          companyService.getSchoolCompanyById(companyId as string | number),
          placementService.getAllocations({ page: 1, status: "Active", company_id: companyId }),
          companyService.getBranches({ company_id: companyId }),
          companyService.getSupervisors({ company_id: companyId }),
        ]);

        if (!isMounted) return;

        setCompanyDetail(detailRes.data?.data || null);
        setActiveAllocationsCount(activeAllocRes.data?.meta?.total || activeAllocRes.data?.data?.length || 0);
        setBranches(branchesRes.data?.data || []);
        setSupervisors(supervisorsRes.data?.data || []);
      } catch (err: unknown) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsMetadataLoading(false);
        }
      }
    };
    fetchMetadata();
    return () => {
      isMounted = false;
    };
  }, [companyId, authLoading]);

  useEffect(() => {
    if (!branchId) {
      setSchedules([]);
      return;
    }
    let isMounted = true;
    const fetchSchedules = async () => {
      try {
        const res = await companyService.getWorkSchedules({
          per_page: 10,
          company_branch_id: Number(branchId),
        });
        if (isMounted) {
          setSchedules(res.data?.data || res.data || []);
        }
      } catch (err: unknown) {
        console.error(err);
      }
    };
    fetchSchedules();
    return () => {
      isMounted = false;
    };
  }, [branchId]);

  const onSubmit = async (data: CompanyAllocationInput) => {
    if (isSavingRef.current || !companyId || !placementId || !placement) return;
    isSavingRef.current = true;
    setIsSaving(true);

    try {
      const payload = {
        company_branch_id: Number(data.branch_id),
        company_supervisor_id: Number(data.company_supervisor_id),
        default_work_schedule_id: Number(data.work_schedule_id),
        status: "Active",
        status_reason: "Alokasi penempatan cabang dan pembimbing lapangan selesai dikonfigurasi.",
      };

      await placementService.updateAllocation(placementId, payload);

      sessionStorage.setItem(
        "alert_message_success",
        `Siswa '${placement.student?.full_name}' berhasil dialokasikan dan status berpindah ke Aktif PKL.`
      );
      router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations");
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const filteredSchedules = schedules.filter((s: WorkSchedule) => s.company_branch_id === Number(branchId));

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/allocations">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/companies")}>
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

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 shadow-sm w-full">
          <div className="flex items-center gap-2 mb-4">
            <User className="text-primary" size={20} />
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
              Informasi Penempatan Siswa
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm text-zinc-700">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nama Siswa</span>
              <span className="text-zinc-900 font-bold text-base block">{placement?.student?.full_name || "-"}</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nomor Induk Siswa (NIS)</span>
              <span className="text-zinc-800 font-mono block">{placement?.student?.student_number || "-"}</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Periode PKL</span>
              <span className="text-zinc-800 block">{placement?.internship_period?.name || "-"}</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Durasi Rencana Magang</span>
              <span className="text-zinc-800 flex items-center gap-1.5">
                <Calendar size={14} className="text-zinc-400" />
                {placement?.start_date} s/d {placement?.end_date}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm w-full">
          <div className="border-b border-zinc-100 pb-3 flex items-center gap-2 mb-6">
            <UserCheck size={18} className="text-zinc-700" />
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
              Konfigurasi Cabang, Pembimbing, & Shift
            </h3>
          </div>

          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                id="branchId"
                label="Pilih Kantor Cabang Penugasan *"
                {...register("branch_id")}
                error={errors.branch_id?.message}
                options={[{ value: "", label: "-- Pilih Kantor Cabang --" }, ...branches.map((b: CompanyBranch) => ({ value: String(b.id), label: b.name }))]}
              />

              <Select
                id="supervisorId"
                label="Pilih Pembimbing Lapangan (Staf Industri) *"
                {...register("company_supervisor_id")}
                error={errors.company_supervisor_id?.message}
                options={[
                  { value: "", label: !branchId ? "-- Pilih kantor cabang terlebih dahulu --" : "-- Pilih Pembimbing Lapangan --" },
                  ...supervisors
                    .filter((s: UserType) => {
                      if (!branchId) return true;
                      const sRec = s as unknown as Record<string, unknown>;
                      const bList = (sRec.company_branches as Record<string, unknown>[]) || [];
                      return bList.length === 0 || bList.some((b) => String(b.id) === String(branchId));
                    })
                    .map((s: UserType) => ({
                      value: String(s.id),
                      label: `${s.full_name || s.username || "Staf"} (${(s as unknown as Record<string, unknown>).position || "Pembimbing"})`,
                    })),
                ]}
                disabled={!branchId}
              />

              <div className="sm:col-span-2">
                <Select
                  id="scheduleId"
                  label="Pilih Shift / Jadwal Kerja *"
                  {...register("work_schedule_id")}
                  error={errors.work_schedule_id?.message}
                  options={[
                    { value: "", label: !branchId ? "-- Pilih kantor cabang terlebih dahulu --" : "-- Pilih Shift Kerja --" },
                    ...filteredSchedules.map((s: WorkSchedule) => {
                      const checkInTime = s.check_in_start ? s.check_in_start.substring(0, 5) : "";
                      const checkOutTime = s.check_out_end ? s.check_out_end.substring(0, 5) : "";
                      return { value: String(s.id), label: `${s.name} (${checkInTime} - ${checkOutTime})` };
                    }),
                  ]}
                  disabled={!branchId}
                />
              </div>
            </div>

            <div className="border-t border-zinc-200 pt-4 flex items-center justify-between">
              <p className="text-sm text-zinc-400 flex items-center gap-1.5">
                <AlertCircle size={16} className="text-zinc-400" />
                Menyimpan alokasi akan memindahkan status siswa menjadi Aktif PKL.
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push(isSchoolManagement ? `/dashboard/company/allocations?company_id=${companyId}` : "/dashboard/company/allocations")}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
                  className="bg-primary hover:bg-primary-hover text-white flex items-center gap-1.5 cursor-pointer"
                  disabled={isSaving}
                  isLoading={isSaving}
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
