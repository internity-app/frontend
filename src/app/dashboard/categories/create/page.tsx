"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Tag, Save, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categoryFormSchema, CategoryFormInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useCreateCategoryMutation } from "@/hooks/mutations/useCategoryMutations";

export default function CreateCategoryPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canCreate = hasPermission("categories:create");

  useEffect(() => {
    setHeaderTitle("Tambah Master Kategori");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const createCategoryMutation = useCreateCategoryMutation();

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
      await createCategoryMutation.mutateAsync({
        name: data.name.trim(),
        description: data.description ? data.description.trim() : undefined,
      });
      router.push("/dashboard/categories");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/categories">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Master Kategori Sektor"
          subtitle="Tambahkan data master kelompok sektor industri & bidang keahlian baru."
          backUrl="/dashboard/categories"
          icon={Tag}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-2xs">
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

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/categories")} disabled={createCategoryMutation.isPending}>
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button type="submit" variant="solid" isLoading={createCategoryMutation.isPending} className="flex items-center gap-1.5 cursor-pointer">
                  <Save size={14} />
                  Simpan Kategori Baru
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
