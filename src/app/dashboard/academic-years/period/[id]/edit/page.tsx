"use client";

import { useEffect, use } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { periodFormSchema, PeriodFormInput } from "@/schemas";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Checkbox from "@/components/ui/Checkbox";
import { Save, Clock, RefreshCw } from "lucide-react";
import { useAcademicYearsQuery, useInternshipPeriodDetailQuery } from "@/hooks/queries/useAcademicQueries";
import { useUpdateInternshipPeriodMutation } from "@/hooks/mutations/useAcademicMutations";

export default function EditPeriodPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const periodId = resolvedParams.id;
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const canUpdate = hasPermission("academic-years:update");

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<PeriodFormInput>({
    resolver: zodResolver(periodFormSchema),
    defaultValues: {
      academic_year_id: "",
      name: "",
      start_date: "",
      end_date: "",
      is_active: false,
    },
  });

  useEffect(() => {
    setHeaderTitle("Edit Data Periode PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const { data: yearsQueryResult, isLoading: isYearsLoading } = useAcademicYearsQuery({ per_page: 50 });
  const { data: resolvedPeriod, isLoading: isPeriodLoading } = useInternshipPeriodDetailQuery(periodId);
  const updateInternshipPeriodMutation = useUpdateInternshipPeriodMutation();

  const academicYears = yearsQueryResult?.data || [];

  useEffect(() => {
    if (resolvedPeriod) {
      const targetYearId = resolvedPeriod.academic_year?.id;
      const strYearId = targetYearId ? String(targetYearId) : "";
      reset({
        academic_year_id: strYearId,
        name: resolvedPeriod.name ?? "",
        start_date: resolvedPeriod.start_date ?? "",
        end_date: resolvedPeriod.end_date ?? "",
        is_active: Boolean(resolvedPeriod.is_active),
      });
      setValue("academic_year_id", strYearId);
    }
  }, [resolvedPeriod, reset, setValue]);

  const onSubmit = async (data: PeriodFormInput) => {
    try {
      const payload = {
        academic_year_id: parseInt(data.academic_year_id),
        name: data.name.trim(),
        start_date: data.start_date,
        end_date: data.end_date,
        is_active: data.is_active,
      };

      await updateInternshipPeriodMutation.mutateAsync({ id: periodId, payload });
      router.push("/dashboard/academic-years");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  const isLoading = isYearsLoading || isPeriodLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat data periode PKL...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Periode PKL #${periodId}`}
          subtitle="Perbarui data tahapan pelaksanaan PKL siswa."
          backUrl="/dashboard/academic-years"
          icon={Clock}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-2xs">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label="Tahun Ajaran *"
              id="period_year"
              value={watch("academic_year_id") || ""}
              onChange={(e) => setValue("academic_year_id", e.target.value)}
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

            <div className="space-y-1.5 pt-2">
              <Checkbox
                label="Setel Sebagai Aktif"
                id="period_is_active"
                checked={watch("is_active")}
                onChange={(e) => setValue("is_active", e.target.checked)}
              />
              <p className="text-xs text-text-muted font-medium leading-relaxed">
                * Menyetel ini sebagai aktif akan otomatis menonaktifkan periode aktif lainnya saat ini di database.
              </p>
            </div>

            <div className="flex gap-2 pt-4 border-t border-border justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/academic-years")}
                disabled={updateInternshipPeriodMutation.isPending}
              >
                Batal
              </Button>

              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={updateInternshipPeriodMutation.isPending}
                  className="flex justify-center items-center gap-1.5 cursor-pointer"
                >
                  <Save size={16} />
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
