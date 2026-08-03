"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Tag } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categoryFormSchema, CategoryFormInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { categoryService } from "@/services";

export default function CreateCategoryPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Tambah Master Kategori");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryFormInput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const onSubmit = async (data: CategoryFormInput) => {
    try {
      setIsSubmitting(true);
      setFormError(null);
      await categoryService.createCategory({
        name: data.name.trim(),
        description: data.description ? data.description.trim() : undefined,
      });
      router.push("/dashboard/categories");
    } catch (err: unknown) {
      console.error("Gagal membuat kategori:", err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setFormError(axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan kategori.");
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

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {formError && (
              <div className="p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
                {formError}
              </div>
            )}

            <Input
              label="Nama Kategori Sektor *"
              {...register("name")}
              placeholder="Contoh: Teknologi Informasi & Rekayasa Perangkat Lunak"
              error={errors.name?.message}
            />

            <Input
              label="Deskripsi Kategori (Opsional)"
              {...register("description")}
              placeholder="Penjelasan ringkas bidang sektor industri"
              error={errors.description?.message}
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
