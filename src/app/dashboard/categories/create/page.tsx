"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Tag } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { categoryService } from "@/services";
import { CreateCategoryPayload } from "@/types";

export default function CreateCategoryPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Tambah Master Kategori");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [formData, setFormData] = useState<CreateCategoryPayload>({
    name: "",
    description: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev: CreateCategoryPayload) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev: Record<string, string>) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errs: Record<string, string> = {};
    if (!formData.name) errs.name = "Nama kategori wajib diisi";

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    try {
      setIsSubmitting(true);
      await categoryService.createCategory(formData);
      router.push("/dashboard/categories");
    } catch (err: unknown) {
      console.error("Gagal membuat kategori:", err);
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
        setErrors({ form: axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan kategori." });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate permission="categories:create">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Master Kategori Sektor"
          subtitle="Tambahkan data master kelompok sektor industri & bidang keahlian baru."
          backUrl="/dashboard/categories"
          icon={Tag}
        />

        <div className="bg-white border border-border rounded-[8px] p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            {errors.form && (
              <div className="p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-[6px] font-semibold">
                {errors.form}
              </div>
            )}

            <Input
              label="Nama Kategori Sektor *"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Contoh: Teknologi Informasi & Rekayasa Perangkat Lunak"
              error={errors.name}
            />

            <Input
              label="Deskripsi Kategori (Opsional)"
              name="description"
              value={formData.description || ""}
              onChange={handleChange}
              placeholder="Penjelasan ringkas bidang sektor industri"
              error={errors.description}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/categories")} disabled={isSubmitting}>
                Batal
              </Button>
              <Button type="submit" variant="solid" isLoading={isSubmitting}>
                Simpan Kategori Baru
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
