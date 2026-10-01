"use client";

import React from "react";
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
import { Save, Clock } from "lucide-react";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useCreateInternshipPeriodMutation } from '@/hooks/mutations/school/internshipPeriodsMutations';

export default function CreatePeriodPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();
  const canCreate = hasPermission("academic-years:create");

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<PeriodFormInput>({
    resolver: zodResolver(periodFormSchema),
    defaultValues: {
      academic_year_id: 0,
      name: "",
      start_date: "",
      end_date: "",
      is_active: false,
    },
  });

  const { data: yearsQueryResult } = useAcademicYearsQuery({ per_page: 50 });
  const createInternshipPeriodMutation = useCreateInternshipPeriodMutation();

  const academicYears = yearsQueryResult?.data || [];

  const watchedAcademicYearId = useWatch({ control, name: "academic_year_id" });

  const onSubmit = async (data: PeriodFormInput) => {
    try {
      const payload = {
        academic_year_id: data.academic_year_id,
        name: data.name.trim(),
        start_date: data.start_date,
        end_date: data.end_date,
        is_active: data.is_active,
      };

      await createInternshipPeriodMutation.mutateAsync(payload);
      router.push("/dashboard/school/academic-years");
    } catch {
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Periode PKL Baru"
          subtitle="Daftarkan periode tahapan pelaksanaan PKL siswa."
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
                ...academicYears.map((ay) => ({ value: String(ay.id), label: ay.name })),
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
                checked={useWatch({ control, name: "is_active" })}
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
                disabled={createInternshipPeriodMutation.isPending}
              >
                Batal
              </Button>

              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  isLoading={createInternshipPeriodMutation.isPending}
                  className="flex justify-center items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Daftarkan Periode
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
