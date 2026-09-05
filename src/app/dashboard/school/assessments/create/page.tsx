"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2, AlertCircle } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defenseAssessmentSchema, DefenseAssessmentInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { SchoolAssessmentTemplate, InternshipPlacement } from "@/types";
import { useCreateDefenseAssessmentMutation } from "@/hooks/mutations/useDefenseAssessmentMutations";
import { useSchoolTemplateDetailQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";

export default function CreateDefenseAssessmentPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const createDefenseAssessmentMutation = useCreateDefenseAssessmentMutation();

  const canCreate = hasPermission("sidang-assessments:create");

  const [placementLabel, setPlacementLabel] = useState<string>("");
  const [activeTemplateId, setActiveTemplateId] = useState<number | string | null>(null);
  const [inlineTemplate, setInlineTemplate] = useState<SchoolAssessmentTemplate | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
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

  const watchedPlacementId = useWatch({ control, name: "internship_placement_id" });
  const watchedScores = useWatch({ control, name: "scores" }) || [];

  const { data: fetchedTemplate, isLoading: isLoadingTemplate } = useSchoolTemplateDetailQuery(
    activeTemplateId,
    Boolean(activeTemplateId)
  );

  const selectedTemplate = inlineTemplate || fetchedTemplate || null;

  useEffect(() => {
    if (fetchedTemplate && !inlineTemplate) {
      if (fetchedTemplate.items && fetchedTemplate.items.length > 0) {
        const initialScores = fetchedTemplate.items.map((item) => ({
          template_item_id: item.id,
          score: 0,
        }));
        setValue("scores", initialScores, { shouldValidate: true });
      }
    }
  }, [fetchedTemplate, inlineTemplate, setValue]);

  const { data: placementsData } = usePlacementsQuery(
    { status: "Active", per_page: 20 },
    canCreate
  );
  const placementsList = useMemo(() => placementsData?.data || [], [placementsData?.data]);

  const fetchPlacementOptions = useCallback(
    async ({ search: query }: { search: string; per_page?: number }) => {
      const q = query.toLowerCase().trim();
      const filtered = q
        ? placementsList.filter(
            (p: InternshipPlacement) =>
              (p.student?.full_name || "").toLowerCase().includes(q) ||
              (p.student?.student_number || "").includes(q) ||
              (p.student?.class?.name || "").toLowerCase().includes(q)
          )
        : placementsList;
      return filtered.map((p: InternshipPlacement) => ({
        value: String(p.id),
        label: `${p.student?.full_name} (NIS: ${p.student?.student_number}) — ${p.student?.class?.name}`,
        raw: p,
      }));
    },
    [placementsList]
  );

  const handlePlacementSelect = (val: string, rawPlacement?: InternshipPlacement) => {
    const numId = Number(val) || 0;
    setValue("internship_placement_id", numId, { shouldValidate: true });
    setInlineTemplate(null);
    setValue("scores", [], { shouldValidate: true });

    if (!val || !rawPlacement) {
      setActiveTemplateId(null);
      return;
    }

    if (rawPlacement.school_assessment_template && rawPlacement.school_assessment_template.items?.length) {
      setInlineTemplate(rawPlacement.school_assessment_template);
      const initialScores = rawPlacement.school_assessment_template.items.map((item) => ({
        template_item_id: item.id,
        score: 0,
      }));
      setValue("scores", initialScores, { shouldValidate: true });
      setActiveTemplateId(null);
    } else {
      const templateId = rawPlacement.school_assessment_template_id || rawPlacement.school_assessment_template?.id;
      if (templateId) {
        setActiveTemplateId(templateId);
      } else {
        setActiveTemplateId(null);
      }
    }
  };

  const calculatedFinalScore = selectedTemplate?.items
    ? selectedTemplate.items.reduce((acc, item) => {
        const scoreObj = watchedScores.find((s) => s.template_item_id === item.id);
        const score = scoreObj ? Number(scoreObj.score) || 0 : 0;
        return acc + (score * (item.weight || 0)) / 100;
      }, 0)
    : 0;

  const onSubmit = async (data: DefenseAssessmentInput) => {
    try {
      await createDefenseAssessmentMutation.mutateAsync({
        internship_placement_id: data.internship_placement_id,
        scores: data.scores.map((s) => ({
          template_item_id: s.template_item_id,
          score: Number(s.score),
        })),
        notes: data.notes?.trim() || undefined,
      });
      router.push("/dashboard/school/assessments");
    } catch {
      // Handled by Axios Interceptor & TanStack Query
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/assessments">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Input Penilaian Sekolah"
          subtitle="Isi rubrik penilaian penguji sekolah berdasarkan performa presentasi & tanya jawab siswa."
          backUrl="/dashboard/school/assessments"
          icon={Award}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
              Identitas Peserta Sidang
            </h3>

            <div className="space-y-1.5 max-w-xl">
              <label className="block text-sm font-semibold text-navy">
                Pilih Siswa PKL <span className="text-danger">*</span>
              </label>
              <AsyncSelect
                placeholder="Cari nama siswa atau NIS..."
                value={watchedPlacementId ? String(watchedPlacementId) : ""}
                initialLabel={placementLabel}
                onChange={(val, opt) => {
                  setPlacementLabel(opt?.label || "");
                  handlePlacementSelect(val, opt?.raw);
                }}
                fetchOptions={fetchPlacementOptions}
                error={errors.internship_placement_id?.message}
              />
            </div>
          </div>

          {isLoadingTemplate ? (
            <div className="rounded-lg border border-border bg-white p-12 text-center text-text-muted flex flex-col items-center justify-center gap-2">
              <Loader2 size={24} className="animate-spin text-navy" />
              <span className="text-xs font-medium">Memuat rubrik penilaian sekolah untuk siswa ini...</span>
            </div>
          ) : selectedTemplate ? (
            <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                    {selectedTemplate.name}
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Isi nilai rentang 0 - 100 untuk setiap aspek penilaian sekolah di bawah ini.
                  </p>
                </div>

                <div className="flex items-center gap-2 px-4 py-2 bg-teal/10 text-teal rounded-lg border border-teal/20">
                  <span className="text-xs font-semibold">Estimasi Nilai Akhir:</span>
                  <span className="text-base font-bold">{calculatedFinalScore.toFixed(2)}</span>
                </div>
              </div>

              {errors.scores?.message && (
                <p className="text-xs text-danger">{errors.scores.message}</p>
              )}

              <div className="space-y-4">
                {selectedTemplate.items?.map((item, index) => (
                  <div key={item.id} className="p-4 rounded-lg border border-border bg-bg">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-navy bg-navy/10 px-2 py-0.5 rounded">
                            Aspek #{index + 1}
                          </span>
                          <span className="text-xs font-bold text-text-muted">Bobot: {item.weight}%</span>
                        </div>
                        <h4 className="text-sm font-bold text-navy mt-1">{item.component_name}</h4>
                      </div>

                      <div className="w-full sm:w-36 shrink-0">
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Nilai (0 - 100) <span className="text-danger">*</span>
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

              <div className="pt-4 border-t border-border mt-6">
                <label className="block text-sm font-semibold text-navy mb-2">
                  Catatan Umum / Kesimpulan (Opsional)
                </label>
                <textarea
                  rows={4}
                  className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-navy placeholder:text-text-muted focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy transition-colors"
                  placeholder="Berikan catatan keseluruhan atau kesimpulan penilaian..."
                  {...register("notes")}
                />
              </div>
            </div>
          ) : watchedPlacementId ? (
            <div className="rounded-lg border border-amber/20 bg-amber/10 p-6 text-amber flex items-start gap-3">
              <AlertCircle size={20} className="shrink-0 mt-0.5 text-amber" />
              <div>
                <h4 className="text-sm font-bold">Rubrik Penilaian Sekolah Belum Ditentukan</h4>
                <p className="text-xs mt-1 text-amber">
                  Siswa yang Anda pilih belum di-assign Template Rubrik Sidang pada data Plotting Penempatan PKL.
                  Silakan atur template penilaian di menu Plotting Penempatan terlebih dahulu.
                </p>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/school/assessments")}
              disabled={createDefenseAssessmentMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              isLoading={createDefenseAssessmentMutation.isPending}
              disabled={!selectedTemplate}
            >
              Simpan Penilaian Sekolah
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
