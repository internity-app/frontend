"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { useCreateAcademicYearMutation } from "@/hooks/mutations/useAcademicMutations";

export default function CreateAcademicYearPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canCreate = hasPermission("academic-years:create");

  useEffect(() => {
    setHeaderTitle("Tambah Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const createAcademicYearMutation = useCreateAcademicYearMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AcademicYearInput>({
    resolver: zodResolver(academicYearSchema),
    defaultValues: {
      name: "",
      is_active: false,
    },
  });

  const onSubmit = async (data: AcademicYearInput) => {
    try {
      await createAcademicYearMutation.mutateAsync({
        name: data.name.trim(),
        is_active: data.is_active,
      });
      router.push("/dashboard/academic-years");
    } catch (err: unknown) {
      console.error("Gagal membuat tahun ajaran:", err);
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Tahun Ajaran Baru"
          subtitle="Tambahkan rentang tahun ajaran akademis baru untuk sekolah."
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
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/academic-years")} disabled={createAcademicYearMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button type="submit" variant="solid" isLoading={createAcademicYearMutation.isPending}>
                  Simpan Tahun Ajaran
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
