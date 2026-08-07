"use client";

import { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Save, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { academicYearSchema, AcademicYearInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useAcademicYearDetailQuery } from "@/hooks/queries/useAcademicQueries";
import { useUpdateAcademicYearMutation } from "@/hooks/mutations/useAcademicMutations";

export default function EditAcademicYearPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const yearId = resolvedParams.id;
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canUpdate = hasPermission("academic-years:update");

  useEffect(() => {
    setHeaderTitle("Ubah Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const { data: academicYear, isLoading } = useAcademicYearDetailQuery(yearId);
  const updateAcademicYearMutation = useUpdateAcademicYearMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<AcademicYearInput>({
    resolver: zodResolver(academicYearSchema),
    defaultValues: {
      name: "",
      is_active: false,
    },
  });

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
      router.push("/dashboard/academic-years");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat data tahun ajaran...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Ubah Tahun Ajaran #${yearId}`}
          subtitle="Perbarui data rentang tahun ajaran akademis."
          backUrl="/dashboard/academic-years"
          icon={Calendar}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-2xs">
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
                checked={watch("is_active")}
                onChange={(e) => setValue("is_active", e.target.checked)}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/academic-years")}
                disabled={updateAcademicYearMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="solid" isLoading={updateAcademicYearMutation.isPending} className="gap-2 cursor-pointer">
                  <Save size={16} />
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
