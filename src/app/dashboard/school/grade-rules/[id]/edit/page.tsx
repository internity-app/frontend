"use client";

import { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Save, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { gradeRuleSchema, GradeRuleInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { useGradeRuleDetailQuery } from '@/hooks/queries/school/assessmentTemplatesQueries';
import { useUpdateGradeRuleMutation } from '@/hooks/mutations/school/assessmentTemplatesMutations';

export default function EditGradeRulePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const ruleId = resolvedParams.id;
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("assessment-templates:update");

  const { data: gradeRule, isLoading } = useGradeRuleDetailQuery(ruleId);
  const updateMutation = useUpdateGradeRuleMutation();

  const {
    register,
    handleSubmit,
    reset,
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

  useEffect(() => {
    if (gradeRule) {
      reset({
        predicate: gradeRule.predicate || "",
        min_score: Number(gradeRule.min_score),
        max_score: Number(gradeRule.max_score),
        description: gradeRule.description || "",
      });
    }
  }, [gradeRule, reset]);

  const onSubmit = async (data: GradeRuleInput) => {
    try {
      await updateMutation.mutateAsync({
        id: Number(ruleId),
        payload: data,
      });
      router.push("/dashboard/school/grade-rules");
    } catch {
      // Handled by TanStack Query & Axios interceptor
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data aturan nilai...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/grade-rules">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Ubah Aturan Predikat Nilai #${ruleId}`}
          subtitle="Perbarui rentang nilai dan predikat kelulusan PKL."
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
                disabled={updateMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  isLoading={updateMutation.isPending}
                  className="gap-2 cursor-pointer"
                >
                  <Save size={16} />
                  Perbarui Predikat
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
