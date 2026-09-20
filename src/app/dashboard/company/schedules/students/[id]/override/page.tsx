"use client";

import React, { use, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, Save, User, RefreshCw } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import PermissionGate from "@/components/auth/PermissionGate";

import { studentScheduleOverrideSchema, StudentScheduleOverrideInput } from "@/schemas";
import { usePlacementDetailQuery } from '@/hooks/queries/school/placementsQueries';
import { useCompanyShiftOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";
import { useOverrideStudentScheduleMutation } from "@/hooks/mutations/student/scheduleOverridesMutations";
import { useAuthStore } from "@/stores/useAuthStore";

export default function StudentScheduleOverridePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const placementId = resolvedParams.id;

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const dateParam = searchParams.get("date") || "";

  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("schedules-override:update");

  const backUrl = queryCompanyId
    ? `/dashboard/company/schedules?company_id=${queryCompanyId}`
    : "/dashboard/company/schedules";

  const { data: placement, isLoading: isPlacementLoading } = usePlacementDetailQuery(placementId);
  const overrideMutation = useOverrideStudentScheduleMutation();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<StudentScheduleOverrideInput>({
    resolver: zodResolver(studentScheduleOverrideSchema),
    defaultValues: {
      internship_placement_id: Number(placementId),
      schedule_date: dateParam,
      work_schedule_id: undefined,
      notes: "",
    },
  });

  useEffect(() => {
    setValue("internship_placement_id", Number(placementId));
    if (dateParam) {
      setValue("schedule_date", dateParam);
    }
  }, [placementId, dateParam, setValue]);

  const onFormSubmit = async (formData: StudentScheduleOverrideInput) => {
    try {
      await overrideMutation.mutateAsync({
        internship_placement_id: formData.internship_placement_id,
        schedule_date: formData.schedule_date,
        work_schedule_id: formData.work_schedule_id,
        notes: formData.notes || undefined,
      });
      router.push(backUrl);
    } catch {
      // Handled by TanStack Query & Axios interceptor
    }
  };

  const fetchWorkSchedules = useCompanyShiftOptionsFetcher();

  if (isPlacementLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data penempatan siswa...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo={backUrl}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Override Jadwal Kerja Siswa"
          subtitle="Atur pergantian shift atau jadwal operasional khusus untuk siswa PKL."
          backUrl={backUrl}
          icon={Calendar}
        />

        {/* Info Siswa */}
        {placement && (
          <div className="bg-teal-internity/5 p-4 rounded-lg border border-teal-internity/20 flex items-start gap-3 w-full">
            <User className="h-5 w-5 text-teal-internity shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="text-slate-500">Informasi Siswa Binaan</p>
              <p className="font-bold text-navy-internity text-sm">
                {placement.student?.full_name || "-"}
              </p>
              <p className="text-slate-500 font-mono">
                NIS: {placement.student?.student_number || "-"} | Kelas: {placement.student?.class?.name || "-"} ({placement.student?.class?.major?.name || "-"})
              </p>
              <p className="text-slate-500">
                Perusahaan: <span className="font-semibold text-navy-internity">{placement.company?.name || "-"}</span>
              </p>
            </div>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm w-full">
          <form noValidate onSubmit={handleSubmit(onFormSubmit)} className="space-y-5">
            <Input type="hidden" {...register("internship_placement_id", { valueAsNumber: true })} />

            <Input
              type="date"
              label="Tanggal Override Jadwal *"
              error={errors.schedule_date?.message}
              {...register("schedule_date")}
            />

            <Controller
              name="work_schedule_id"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  label="Shift / Jadwal Kerja Pengganti *"
                  placeholder="Pilih atau cari shift kerja pengganti..."
                  fetchOptions={fetchWorkSchedules}
                  value={field.value?.toString() || ""}
                  onChange={(val) => field.onChange(val ? Number(val) : undefined)}
                  error={errors.work_schedule_id?.message}
                />
              )}
            />

            <Textarea
              label="Catatan / Alasan Override (Opsional)"
              placeholder="Contoh: Penugasan shift siang / lembur project industri..."
              error={errors.notes?.message}
              {...register("notes")}
              rows={3}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push(backUrl)}
                disabled={overrideMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  isLoading={overrideMutation.isPending}
                  className="gap-2 cursor-pointer"
                >
                  <Save size={16} />
                  Simpan Override Jadwal
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
