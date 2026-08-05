"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Tag } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categoryFormSchema, CategoryFormInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useCategoryDetailQuery } from "@/hooks/queries/useCategoryQueries";
import { useUpdateCategoryMutation } from "@/hooks/mutations/useCategoryMutations";

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = Number(params.id);
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canUpdate = hasPermission("categories:update");

  useEffect(() => {
    setHeaderTitle("Ubah Master Kategori");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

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
      router.push("/dashboard/categories");
    } catch (err: unknown) {
      console.error("Gagal memperbarui kategori:", err);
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
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/categories">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Master Kategori Sektor"
          subtitle="Perbarui data master kelompok sektor industri & bidang keahlian."
          backUrl="/dashboard/categories"
          icon={Tag}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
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
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/categories")} disabled={updateCategoryMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="solid" isLoading={updateCategoryMutation.isPending}>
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
