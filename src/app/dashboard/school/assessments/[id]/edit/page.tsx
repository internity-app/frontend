"use client";

import React, { useEffect, useMemo, use } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2, AlertCircle } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defenseAssessmentSchema, DefenseAssessmentInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { SchoolAssessmentTemplate } from "@/types";
import { useUpdateDefenseAssessmentMutation } from "@/hooks/mutations/school/assessmentsMutations";
import { useDefenseAssessmentDetailQuery } from "@/hooks/queries/school/assessmentsQueries";

export default function EditDefenseAssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = Number(resolvedParams.id);
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const updateDefenseAssessmentMutation = useUpdateDefenseAssessmentMutation();
  const { data: assessmentData, isLoading: isLoadingDetail } = useDefenseAssessmentDetailQuery(id);

  const canUpdate = hasPermission("sidang-assessments:update");

  const student = assessmentData?.internship_placement?.student;
  const placementLabel = student
    ? `${student.full_name || "Siswa"} (NIS: ${student.student_number || "-"})`
    : "Siswa PKL";

  const selectedTemplate = useMemo<SchoolAssessmentTemplate | null>(() => {
    if (!assessmentData?.school_assessment_template) return null;
    const template: SchoolAssessmentTemplate = { ...assessmentData.school_assessment_template };
    if ((!template.items || template.items.length === 0) && assessmentData.scores) {
      template.items = assessmentData.scores.map((s) => ({
        id: s.school_assessment_template_item_id,
        component_name: s.component_name || "",
        weight: s.weight || 0,
      }));
    }
    return template;
  }, [assessmentData]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<DefenseAssessmentInput>({
    resolver: zodResolver(defenseAssessmentSchema),
    defaultValues: {
      internship_placement_id: 0,
      scores: [],
      notes: "",
    },
  });

  const watchedScores = useWatch({ control, name: "scores" }) || [];

  useEffect(() => {
    if (assessmentData) {
      const pId = Number(assessmentData.internship_placement?.id || assessmentData.internship_placement_id) || 0;
      const templateItems = selectedTemplate?.items || assessmentData.school_assessment_template?.items || [];

      const scoreItems: { template_item_id: number; score: number }[] = [];
      templateItems.forEach((tItem: { id: number }) => {
        const found = assessmentData.scores?.find(
          (s) => (s.template_item?.id || s.school_assessment_template_item_id) === tItem.id
        );
        scoreItems.push({
          template_item_id: tItem.id,
          score: found ? Number(found.score) : 0,
        });
      });

      reset({
        internship_placement_id: pId,
        scores: scoreItems,
        notes: assessmentData.notes || "",
      });
    }
  }, [assessmentData, selectedTemplate, reset]);

  const calculatedFinalScore = selectedTemplate?.items
    ? selectedTemplate.items.reduce((acc, item) => {
        const scoreObj = watchedScores.find((s) => s.template_item_id === item.id);
        const score = scoreObj ? Number(scoreObj.score) || 0 : 0;
        return acc + (score * (item.weight || 0)) / 100;
      }, 0)
    : 0;

  const onSubmit = async (data: DefenseAssessmentInput) => {
    try {
      await updateDefenseAssessmentMutation.mutateAsync({
        id,
        payload: {
          internship_placement_id: data.internship_placement_id,
          scores: data.scores.map((s) => ({
            template_item_id: s.template_item_id,
            score: Number(s.score),
          })),
          notes: data.notes?.trim() || undefined,
        },
      });
      router.push("/dashboard/school/assessments");
    } catch {
      // Handled by Axios Interceptor & TanStack Query
    }
  };

  if (isLoadingDetail) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-sm gap-2">
        <Loader2 size={24} className="animate-spin text-teal-internity" />
        <span>Memuat data penilaian...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/assessments">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Ubah Penilaian Sekolah"
          subtitle="Ubah nilai penguji sekolah berdasarkan performa presentasi & tanya jawab siswa."
          backUrl="/dashboard/school/assessments"
          icon={Award}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-3">
              Identitas Peserta Penilaian Sekolah
            </h3>

            <div className="space-y-1.5 max-w-xl">
              <label className="block text-sm font-semibold text-navy-internity">
                Siswa PKL yang Dinilai
              </label>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-3">
                <div className="p-2 bg-teal-internity/10 text-teal-internity rounded-full shrink-0">
                  <Award size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-navy-internity">{placementLabel}</h4>
                </div>
              </div>
            </div>
          </div>

          {selectedTemplate ? (
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                    {selectedTemplate.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Isi nilai rentang 0 - 100 untuk setiap aspek penilaian sekolah di bawah ini.
                  </p>
                </div>

                <div className="flex items-center gap-2 px-4 py-2 bg-teal-internity/10 text-teal-internity rounded-lg border border-teal-internity/20">
                  <span className="text-xs font-semibold">Estimasi Nilai Akhir:</span>
                  <span className="text-base font-bold">{calculatedFinalScore.toFixed(2)}</span>
                </div>
              </div>

              {errors.scores?.message && (
                <p className="text-xs text-red-600">{errors.scores.message}</p>
              )}

              <div className="space-y-4">
                {selectedTemplate.items?.map((item, index) => (
                  <div key={item.id} className="p-4 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-navy-internity bg-navy-internity/10 px-2 py-0.5 rounded">
                            Aspek #{index + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-500">Bobot: {item.weight}%</span>
                        </div>
                        <h4 className="text-sm font-bold text-navy-internity mt-1">{item.component_name}</h4>
                      </div>

                      <div className="w-full sm:w-36 shrink-0">
                        <label className="block text-xs font-semibold text-slate-500 mb-1">
                          Nilai (0 - 100) <span className="text-red-600">*</span>
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="0"
                          {...register(`scores.${index}.score`, {
                            valueAsNumber: true,
                            min: { value: 0, message: "Minimal 0" },
                            max: { value: 100, message: "Maksimal 100" },
                          })}
                          error={errors.scores?.[index]?.score?.message}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-200 mt-6">
                <label className="block text-sm font-semibold text-navy-internity mb-2">
                  Catatan Umum / Kesimpulan (Opsional)
                </label>
                <textarea
                  rows={4}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-navy-internity placeholder:text-slate-500 focus:border-navy-internity focus:outline-none focus:ring-1 focus:ring-navy-internity transition-colors"
                  placeholder="Berikan catatan keseluruhan atau kesimpulan penilaian..."
                  {...register("notes")}
                />
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-6 text-amber-500 flex items-start gap-3">
              <AlertCircle size={20} className="shrink-0 mt-0.5 text-amber-500" />
              <div>
                <h4 className="text-sm font-bold">Rubrik Penilaian Sekolah Belum Ditentukan</h4>
                <p className="text-xs mt-1 text-amber-500">
                  Siswa ini belum memiliki data Template Rubrik Penilaian Sekolah.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/school/assessments")}
              disabled={updateDefenseAssessmentMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="teal-internity"
              isLoading={updateDefenseAssessmentMutation.isPending}
              disabled={!selectedTemplate}
            >
              Simpan Perubahan Penilaian
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
