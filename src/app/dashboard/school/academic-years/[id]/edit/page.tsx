"use client";

import { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Save, RefreshCw } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { academicYearSchema, AcademicYearInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { useAcademicYearDetailQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useUpdateAcademicYearMutation } from '@/hooks/mutations/school/academicYearsMutations';

export default function EditAcademicYearPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const yearId = resolvedParams.id;
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("academic-years:update");

  const { data: academicYear, isLoading } = useAcademicYearDetailQuery(yearId);
  const updateAcademicYearMutation = useUpdateAcademicYearMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<AcademicYearInput>({
    resolver: zodResolver(academicYearSchema),
    defaultValues: {
      name: "",
      is_active: false,
    },
  });

  const watchedIsActive = useWatch({ control, name: "is_active" });

  useEffect(() => {
    if (academicYear) {
      reset({
        name: academicYear.name || "",
        is_active: Boolean(academicYear.is_active),
      });
    }
  }, [academicYear, reset]);

  const onSubmit = async (data: AcademicYearInput) => {
    try {
      await updateAcademicYearMutation.mutateAsync({
        id: yearId,
        payload: {
          name: data.name.trim(),
          is_active: data.is_active,
        },
      });
      router.push("/dashboard/school/academic-years");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data tahun ajaran...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Ubah Tahun Ajaran #${yearId}`}
          subtitle="Perbarui data rentang tahun ajaran akademis."
          backUrl="/dashboard/school/academic-years"
          icon={Calendar}
        />

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Nama Tahun Ajaran *"
              {...register("name")}
              placeholder="Contoh: 2026/2027"
              error={errors.name?.message}
            />

            <div className="pt-2">
              <Checkbox
                id="is_active"
                label="Setel sebagai Tahun Ajaran Aktif"
                checked={watchedIsActive}
                onChange={(e) => setValue("is_active", e.target.checked)}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/school/academic-years")}
                disabled={updateAcademicYearMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="teal-internity" isLoading={updateAcademicYearMutation.isPending} className="gap-2 cursor-pointer">
                  <Save size={14} />
                  Perbarui Tahun Ajaran
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
