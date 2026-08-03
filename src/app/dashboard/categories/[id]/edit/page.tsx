"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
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

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = Number(params.id);
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Ubah Master Kategori");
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
  } = useForm<CategoryFormInput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  useEffect(() => {
    if (!categoryId) return;
    let isMounted = true;

    const fetchCategory = async () => {
      try {
        setIsLoading(true);
        const res = await categoryService.getCategoryById(categoryId);
        if (!isMounted) return;
        const cat = res.data?.data || res.data;
        if (cat) {
          setValue("name", cat.name || "");
          setValue("description", cat.description || "");
        }
      } catch (err) {
        console.error("Gagal memuat detail kategori:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchCategory();
    return () => {
      isMounted = false;
    };
  }, [categoryId, setValue]);

  const onSubmit = async (data: CategoryFormInput) => {
    try {
      setIsSubmitting(true);
      setFormError(null);
      await categoryService.updateCategory(categoryId, {
        name: data.name.trim(),
        description: data.description ? data.description.trim() : undefined,
      });
      router.push("/dashboard/categories");
    } catch (err: unknown) {
      console.error("Gagal memperbarui kategori:", err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setFormError(axiosErr.response?.data?.message || "Terjadi kesalahan saat memperbarui kategori.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat data kategori...</p>
      </div>
    );
  }

  return (
    <PermissionGate permission="categories:update">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Master Kategori Sektor"
          subtitle="Perbarui data master kelompok sektor industri & bidang keahlian."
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
                Perbarui Kategori
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
