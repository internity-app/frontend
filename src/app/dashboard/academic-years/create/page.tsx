"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Calendar } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { academicYearSchema, AcademicYearInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { academicService } from "@/services";

export default function CreateAcademicYearPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Tambah Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      setIsSubmitting(true);
      setFormError(null);
      await academicService.createAcademicYear({
        name: data.name.trim(),
        is_active: data.is_active,
      });
      sessionStorage.setItem("alert_message_success", `Tahun ajaran '${data.name.trim()}' berhasil dibuat.`);
      router.push("/dashboard/academic-years");
    } catch (err: unknown) {
      console.error("Gagal membuat tahun ajaran:", err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setFormError(axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan tahun ajaran.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate permission="academic-years:create">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Tahun Ajaran Baru"
          subtitle="Tambahkan rentang tahun ajaran akademis baru untuk sekolah."
          backUrl="/dashboard/academic-years"
          icon={Calendar}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {formError && (
              <div className="p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
                {formError}
              </div>
            )}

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
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/academic-years")} disabled={isSubmitting}>
                Batal
              </Button>
              <Button type="submit" variant="solid" isLoading={isSubmitting}>
                Simpan Tahun Ajaran
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
