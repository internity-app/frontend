"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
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

export default function EditAcademicYearPage() {
  const router = useRouter();
  const params = useParams();
  const yearId = Number(params.id);
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Ubah Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [formError, setFormError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    if (!yearId) return;
    let isMounted = true;

    const fetchYear = async () => {
      try {
        setIsLoading(true);
        const res = await academicService.getAcademicYears({ per_page: 50 });
        if (!isMounted) return;
        const years = res.data?.data || res.data || [];
        const found = Array.isArray(years) ? years.find((y) => y.id === yearId) : null;

        if (found) {
          setValue("name", found.name || "");
          setValue("is_active", !!found.is_active);
        }
      } catch (err) {
        console.error("Gagal memuat detail tahun ajaran:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchYear();
    return () => {
      isMounted = false;
    };
  }, [yearId, setValue]);

  const onSubmit = async (data: AcademicYearInput) => {
    try {
      setIsSubmitting(true);
      setFormError(null);
      await academicService.updateAcademicYear(yearId, {
        name: data.name.trim(),
        is_active: data.is_active,
      });
      sessionStorage.setItem("alert_message_success", `Tahun ajaran '${data.name.trim()}' berhasil diperbarui.`);
      router.push("/dashboard/academic-years");
    } catch (err: unknown) {
      console.error("Gagal memperbarui tahun ajaran:", err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setFormError(axiosErr.response?.data?.message || "Terjadi kesalahan saat memperbarui tahun ajaran.");
    } finally {
      setIsSubmitting(false);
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
    <PermissionGate permission="academic-years:update">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Ubah Tahun Ajaran"
          subtitle="Perbarui data rentang tahun ajaran akademis."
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
                Perbarui Tahun Ajaran
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
