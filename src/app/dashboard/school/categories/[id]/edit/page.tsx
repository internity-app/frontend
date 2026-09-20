"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Tag, Save, X, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categoryFormSchema, CategoryFormInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";

import { useCategoryDetailQuery } from '@/hooks/queries/school/categoriesQueries';
import { useUpdateCategoryMutation } from '@/hooks/mutations/school/categoriesMutations';

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = Number(params.id);
  const { hasPermission } = useAuthStore();


  const canUpdate = hasPermission("categories:update");


  const { data: categoryData, isLoading } = useCategoryDetailQuery(categoryId);
  const updateCategoryMutation = useUpdateCategoryMutation();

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
    if (categoryData) {
      setValue("name", categoryData.name || "");
      setValue("description", categoryData.description || "");
    }
  }, [categoryData, setValue]);

  const onSubmit = async (data: CategoryFormInput) => {
    try {
      await updateCategoryMutation.mutateAsync({
        id: categoryId,
        payload: {
          name: data.name.trim(),
          description: data.description ? data.description.trim() : undefined,
        },
      });
      router.push("/dashboard/school/categories");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data kategori...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/categories">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Master Kategori Sektor"
          subtitle="Perbarui data master kelompok sektor industri & bidang keahlian."
          backUrl="/dashboard/school/categories"
          icon={Tag}
        />

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Nama Kategori Sektor *"
              {...register("name")}
              placeholder="Contoh: Teknologi Informasi & Rekayasa Perangkat Lunak"
              error={errors.name?.message}
            />

            <Textarea
              label="Deskripsi Kategori (Opsional)"
              {...register("description")}
              placeholder="Penjelasan ringkas bidang sektor industri..."
              error={errors.description?.message}
              rows={3}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/school/categories")} disabled={updateCategoryMutation.isPending}>
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="teal-internity" isLoading={updateCategoryMutation.isPending} className="flex items-center gap-1.5 cursor-pointer">
                  <Save size={14} />
                  Perbarui Kategori
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
