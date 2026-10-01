"use client";

import { useEffect, use } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { periodFormSchema, PeriodFormInput } from "@/schemas";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Checkbox from "@/components/ui/Checkbox";
import { Save, Clock, RefreshCw } from "lucide-react";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodDetailQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useUpdateInternshipPeriodMutation } from '@/hooks/mutations/school/internshipPeriodsMutations';

export default function EditPeriodPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const periodId = resolvedParams.id;
  const { hasPermission } = useAuthStore();
  const router = useRouter();
  const canUpdate = hasPermission("academic-years:update");

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<PeriodFormInput>({
    resolver: zodResolver(periodFormSchema),
    defaultValues: {
      name: "",
      academic_year_id: 0,
      start_date: "",
      end_date: "",
      is_active: false,
    },
  });

  const watchedAcademicYearId = useWatch({ control, name: "academic_year_id" });
  const watchedIsActive = useWatch({ control, name: "is_active" });

  const { data: yearsQueryResult, isLoading: isYearsLoading } = useAcademicYearsQuery({ per_page: 50 });
  const { data: resolvedPeriod, isLoading: isPeriodLoading } = useInternshipPeriodDetailQuery(periodId);
  const updateInternshipPeriodMutation = useUpdateInternshipPeriodMutation();

  const academicYears = yearsQueryResult?.data || [];

  useEffect(() => {
    if (resolvedPeriod) {
      const targetYearId = resolvedPeriod.academic_year?.id;
      reset({
        academic_year_id: targetYearId || 0,
        name: resolvedPeriod.name ?? "",
        start_date: resolvedPeriod.start_date ?? "",
        end_date: resolvedPeriod.end_date ?? "",
        is_active: Boolean(resolvedPeriod.is_active),
      });
      setValue("academic_year_id", targetYearId || 0);
    }
  }, [resolvedPeriod, reset, setValue]);

  const onSubmit = async (data: PeriodFormInput) => {
    try {
      const payload = {
        academic_year_id: data.academic_year_id,
        name: data.name.trim(),
        start_date: data.start_date,
        end_date: data.end_date,
        is_active: data.is_active,
      };

      await updateInternshipPeriodMutation.mutateAsync({ id: periodId, payload });
      router.push("/dashboard/school/academic-years");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  const isLoading = isYearsLoading || isPeriodLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data periode PKL...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Periode PKL #${periodId}`}
          subtitle="Perbarui data tahapan pelaksanaan PKL siswa."
          backUrl="/dashboard/school/academic-years"
          icon={Clock}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label="Tahun Ajaran *"
              id="period_year"
              value={watchedAcademicYearId ? String(watchedAcademicYearId) : ""}
              onChange={(e) => setValue("academic_year_id", Number(e.target.value) || 0)}
              error={errors.academic_year_id?.message}
              options={[
                { value: "", label: "Pilih Tahun Ajaran" },
                ...academicYears.map((y) => ({ value: String(y.id), label: y.name })),
              ]}
            />

            <Input
              label="Nama Periode PKL *"
              id="period_name"
              {...register("name")}
              error={errors.name?.message}
              placeholder="Contoh: Tahap I (Januari - Juni 2025)"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Tanggal Mulai *"
                type="date"
                id="period_start"
                {...register("start_date")}
                error={errors.start_date?.message}
              />

              <Input
                label="Tanggal Selesai *"
                type="date"
                id="period_end"
                {...register("end_date")}
                error={errors.end_date?.message}
              />
            </div>

            <div className="pt-2">
              <Checkbox
                label="Setel Sebagai Aktif"
                id="period_is_active"
                checked={watchedIsActive}
                onChange={(e) => setValue("is_active", e.target.checked)}
              />
              <p className="text-xs text-slate-500 font-medium leading-relaxed pt-1">
                * Menyetel ini sebagai aktif akan otomatis menonaktifkan periode aktif lainnya saat ini di database.
              </p>
            </div>

            <div className="flex gap-2 pt-4 border-t border-slate-200 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/school/academic-years")}
                disabled={updateInternshipPeriodMutation.isPending}
              >
                Batal
              </Button>

              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  isLoading={updateInternshipPeriodMutation.isPending}
                  className="flex justify-center items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
