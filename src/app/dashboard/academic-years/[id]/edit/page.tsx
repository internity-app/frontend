"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Calendar } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { academicYearSchema, AcademicYearInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useAcademicYearDetailQuery } from "@/hooks/queries/useAcademicQueries";
import { useUpdateAcademicYearMutation } from "@/hooks/mutations/useAcademicMutations";

export default function EditAcademicYearPage() {
  const router = useRouter();
  const params = useParams();
  const yearId = Number(params.id);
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
      setValue("name", academicYear.name || "");
      setValue("is_active", !!academicYear.is_active);
    }
  }, [academicYear, setValue]);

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
    } catch (err: unknown) {
      console.error("Gagal memperbarui tahun ajaran:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat data tahun ajaran...</p>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Ubah Tahun Ajaran"
          subtitle="Perbarui data rentang tahun ajaran akademis."
          backUrl="/dashboard/academic-years"
          icon={Calendar}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Nama Tahun Ajaran *"
              {...register("name")}
              placeholder="Contoh: 2026/2027"
              error={errors.name?.message}
            />

            <div className="flex items-center gap-3 pt-2">
              <input
                type="checkbox"
                id="is_active"
                {...register("is_active")}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
              />
              <label htmlFor="is_active" className="text-sm font-medium text-navy cursor-pointer">
                Set sebagai Tahun Ajaran Aktif
              </label>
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
                <Button type="submit" variant="solid" isLoading={updateAcademicYearMutation.isPending}>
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
