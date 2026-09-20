"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Calculator, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { gradeRuleSchema, GradeRuleInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { useCreateGradeRuleMutation } from '@/hooks/mutations/school/assessmentTemplatesMutations';

export default function CreateGradeRulePage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("assessment-templates:create");

  const createMutation = useCreateGradeRuleMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GradeRuleInput>({
    resolver: zodResolver(gradeRuleSchema),
    defaultValues: {
      min_score: 0,
      max_score: 100,
      predicate: "",
      description: "",
    },
  });

  const onSubmit = async (data: GradeRuleInput) => {
    try {
      await createMutation.mutateAsync(data);
      router.push("/dashboard/school/grade-rules");
    } catch {
      // Handled by TanStack Query & Axios interceptor
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/grade-rules">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Aturan Predikat Nilai"
          subtitle="Konfigurasi rentang nilai minimal, maksimal, serta predikat kelulusan PKL."
          backUrl="/dashboard/school/grade-rules"
          icon={Calculator}
        />

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm w-full">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Nama Predikat *"
              placeholder="Contoh: Amat Baik, A, Sangat Kompeten"
              error={errors.predicate?.message}
              {...register("predicate")}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nilai Minimal *"
                type="number"
                step="0.01"
                placeholder="0"
                error={errors.min_score?.message}
                {...register("min_score", { valueAsNumber: true })}
              />
              <Input
                label="Nilai Maksimal *"
                type="number"
                step="0.01"
                placeholder="100"
                error={errors.max_score?.message}
                {...register("max_score", { valueAsNumber: true })}
              />
            </div>

            <Input
              label="Deskripsi (Opsional)"
              placeholder="Keterangan singkat tentang predikat ini..."
              error={errors.description?.message}
              {...register("description")}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school/grade-rules")}
                disabled={createMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  isLoading={createMutation.isPending}
                  className="gap-2 cursor-pointer"
                >
                  <Save size={16} />
                  Simpan Predikat
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
