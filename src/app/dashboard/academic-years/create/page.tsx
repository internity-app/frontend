"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Calendar } from "lucide-react";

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

  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setErrors({ name: "Nama tahun ajaran wajib diisi" });
      return;
    }

    try {
      setIsSubmitting(true);
      await academicService.createAcademicYear({
        name: name.trim(),
        is_active: isActive,
      });
      sessionStorage.setItem("alert_message_success", `Tahun ajaran '${name.trim()}' berhasil dibuat.`);
      router.push("/dashboard/academic-years");
    } catch (err: unknown) {
      console.error("Gagal membuat tahun ajaran:", err);
      const axiosErr = err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } };
      const serverErr = axiosErr.response?.data?.errors;
      if (serverErr && typeof serverErr === "object") {
        const formatted: Record<string, string> = {};
        Object.keys(serverErr).forEach((k) => {
          const fieldErrors = serverErr[k];
          if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
            formatted[k] = fieldErrors[0];
          }
        });
        setErrors(formatted);
      } else {
        setErrors({ form: axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan tahun ajaran." });
      }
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

        <div className="bg-white border border-border rounded-[8px] p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            {errors.form && (
              <div className="p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-[6px] font-semibold">
                {errors.form}
              </div>
            )}

            <Input
              label="Nama Tahun Ajaran *"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors({ ...errors, name: "" });
              }}
              placeholder="Contoh: 2026/2027"
              error={errors.name}
            />

            <div className="flex items-center gap-3 pt-2">
              <input
                type="checkbox"
                id="is_active"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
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
