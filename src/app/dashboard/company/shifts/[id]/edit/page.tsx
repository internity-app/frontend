"use client";

import React, { useEffect, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyShiftSchema, CompanyShiftInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import Input from "@/components/ui/Input";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Clock, Save, ShieldAlert, RefreshCw } from "lucide-react";
import { CompanyBranch, WorkSchedule } from "@/types";
import { useCompanyBranchesQuery } from "@/hooks/queries/company/branchesQueries";
import { useCompanyShiftDetailQuery } from "@/hooks/queries/company/workSchedulesQueries";
import { useUpdateCompanyShiftMutation } from "@/hooks/mutations/company/workSchedulesMutations";
import { ROLE_IDS } from "@/constants/roles";

export default function EditShiftPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const shiftId = resolvedParams.id;
  const { hasPermission, hasRole, hasRoleType, user, isLoading: authLoading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole(ROLE_IDS.SUPER_ADMIN) || hasRoleType("school");

  const companyId =
    isSchoolManagement && queryCompanyId
      ? Number(queryCompanyId)
      : Number(
          user?.company_id ||
            user?.profile?.company_id ||
            user?.company_supervisor?.company_id
        ) || undefined;

  const canUpdate = hasPermission("work-schedules:update");

  const { data: branchesQueryResult } = useCompanyBranchesQuery(
    companyId ? { company_id: companyId } : undefined,
    !authLoading && Boolean(companyId)
  );

  const branches = branchesQueryResult?.data || [];

  const { data: shiftDetail, isLoading } = useCompanyShiftDetailQuery(shiftId, !authLoading);
  const updateShiftMutation = useUpdateCompanyShiftMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyShiftInput>({
    resolver: zodResolver(companyShiftSchema),
    defaultValues: {
      name: "",
      company_branch_id: 0,
      work_start_time: "08:00",
      work_end_time: "17:00",
      late_after: "08:15",
      is_monday: true,
      is_tuesday: true,
      is_wednesday: true,
      is_thursday: true,
      is_friday: true,
      is_saturday: false,
      is_sunday: false,
      is_active: true,
    },
  });

  const watchedValues = useWatch({ control });

  useEffect(() => {
    if (shiftDetail) {
      const data = shiftDetail as WorkSchedule;
      setValue("company_branch_id", data.company_branch_id ? Number(data.company_branch_id) : 0);
      setValue("name", data.name ?? "");
      setValue("is_active", Boolean(data.is_active));

      setValue("work_start_time", data.work_start_time ? String(data.work_start_time).substring(0, 5) : "");
      setValue("work_end_time", data.work_end_time ? String(data.work_end_time).substring(0, 5) : "");
      setValue("late_after", data.late_after ? String(data.late_after).substring(0, 5) : "");
      
      setValue("is_monday", Boolean(data.is_monday));
      setValue("is_tuesday", Boolean(data.is_tuesday));
      setValue("is_wednesday", Boolean(data.is_wednesday));
      setValue("is_thursday", Boolean(data.is_thursday));
      setValue("is_friday", Boolean(data.is_friday));
      setValue("is_saturday", Boolean(data.is_saturday));
      setValue("is_sunday", Boolean(data.is_sunday));
    }
  }, [shiftDetail, setValue]);

  const onSubmit = async (data: CompanyShiftInput) => {
    if (!shiftId) return;

    try {
      const payload: Record<string, string | number | boolean | null | undefined | string[]> = {
        company_branch_id: Number(data.company_branch_id),
        name: data.name.trim(),
        work_start_time: data.work_start_time,
        work_end_time: data.work_end_time,
        late_after: data.late_after,
        is_active: data.is_active,
        is_monday: data.is_monday,
        is_tuesday: data.is_tuesday,
        is_wednesday: data.is_wednesday,
        is_thursday: data.is_thursday,
        is_friday: data.is_friday,
        is_saturday: data.is_saturday,
        is_sunday: data.is_sunday,
      };

      await updateShiftMutation.mutateAsync({
        id: shiftId,
        payload,
      });

      router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts");
    } catch {
      // handled
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-slate-500/70" />
        <span className="text-xs font-medium">Memuat data shift kerja...</span>
      </div>
    );
  }

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/shifts">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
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
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/shifts">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Formulir Edit Shift Kerja"
          subtitle="Perbarui jam masuk, jam pulang, dan toleransi keterlambatan jam kerja magang."
          backUrl={isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts"}
          icon={Clock}
        />
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm w-full">
          <div className="border-b border-slate-200 pb-3 flex items-center gap-2 mb-6">
            <Clock size={18} className="text-navy-internity" />
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
              Formulir Edit Shift Kerja
            </h3>
          </div>

          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 w-full">
                <Select
                  id="company_branch_id"
                  label="Pilih Kantor Cabang *"
                  value={watchedValues.company_branch_id ? String(watchedValues.company_branch_id) : ""}
                  onChange={(e) => setValue("company_branch_id", Number(e.target.value))}
                  options={[
                    { value: "", label: "-- Pilih Kantor Cabang --" },
                    ...branches.map((b: CompanyBranch) => ({ value: String(b.id), label: b.name })),
                  ]}
                  error={errors.company_branch_id?.message}
                />
              </div>

              <Input
                label="Nama Shift Kerja *"
                id="name"
                {...register("name")}
                error={errors.name?.message}
                placeholder="e.g. Shift Pagi / Siang / Full Time"
              />

              <Input
                label="Jam Masuk Resmi *"
                id="workStartTime"
                type="time"
                {...register("work_start_time")}
                error={errors.work_start_time?.message}
              />

              <Input
                label="Jam Pulang Resmi *"
                id="workEndTime"
                type="time"
                {...register("work_end_time")}
                error={errors.work_end_time?.message}
              />

              <Input
                label="Batas Toleransi Terlambat (Batas Check-in On-Time) *"
                id="lateAfter"
                type="time"
                {...register("late_after")}
                error={errors.late_after?.message}
              />

              <div className="flex items-center gap-2 pt-6">
                <Checkbox
                  id="isActive"
                  label="Aktifkan Pola Shift Ini"
                  checked={!!watchedValues.is_active}
                  onChange={(e) => setValue("is_active", e.target.checked)}
                />
              </div>

              <div className="sm:col-span-2 border-t border-slate-200 pt-5 space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Pilih Hari Kerja Aktif
                </label>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
                  {[
                    { label: "Senin", key: "is_monday" },
                    { label: "Selasa", key: "is_tuesday" },
                    { label: "Rabu", key: "is_wednesday" },
                    { label: "Kamis", key: "is_thursday" },
                    { label: "Jumat", key: "is_friday" },
                    { label: "Sabtu", key: "is_saturday" },
                    { label: "Minggu", key: "is_sunday" },
                  ].map((item) => (
                    <div key={item.key} className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-50 transition select-none">
                      <Checkbox
                        id={`day-${item.key}`}
                        label={item.label}
                        checked={watchedValues[item.key as keyof CompanyShiftInput] as boolean}
                        onChange={(e) => setValue(item.key as keyof CompanyShiftInput, e.target.checked)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts")}
                disabled={updateShiftMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="teal-internity"
                className="flex items-center gap-1.5 cursor-pointer"
                isLoading={updateShiftMutation.isPending}
              >
                <Save size={14} />
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
