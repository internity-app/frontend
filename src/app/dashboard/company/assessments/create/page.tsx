"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";

import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAssessmentSchema, CompanyAssessmentInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { CompanyAssessmentTemplate, InternshipPlacement } from "@/types";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { useCompanyTemplatesQuery, useCompanyTemplateDetailQuery } from "@/hooks/queries/useCompanyAssessmentTemplateQueries";
import { useCreateCompanyAssessmentMutation } from "@/hooks/mutations/useCompanyAssessmentMutations";

export default function CreateCompanyAssessmentPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();

  const canCreate = hasPermission("industry-assessments:create");

  const [placementLabel, setPlacementLabel] = useState<string>("");
  const [templateLabel, setTemplateLabel] = useState<string>("");

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyAssessmentInput>({
    resolver: zodResolver(companyAssessmentSchema),
    defaultValues: {
      internship_placement_id: 0,
      company_assessment_template_id: "",
      scores: [],
      notes: "",
    },
  });

  const { fields, replace } = useFieldArray({
    control,
    name: "scores",
  });

  const placementId = useWatch({ control, name: "internship_placement_id" });
  const templateId = useWatch({ control, name: "company_assessment_template_id" });

  const { data: placementsData } = usePlacementsQuery({ status: "Active", per_page: 20 });
  const placements = useMemo(() => placementsData?.data || [], [placementsData?.data]);

  const { data: templatesData } = useCompanyTemplatesQuery({ per_page: 20 });
  const templates = useMemo(() => templatesData?.data || [], [templatesData?.data]);

  const { data: selectedTemplate, isLoading: isLoadingTemplateDetail } = useCompanyTemplateDetailQuery(
    templateId ? Number(templateId) : null,
    Boolean(templateId)
  );

  const fetchPlacementOptions = useCallback(async ({ search: query }: { search: string }) => {
    const q = query.toLowerCase();
    const filtered = query
      ? placements.filter((p: InternshipPlacement) =>
          (p.student?.full_name?.toLowerCase() || "").includes(q) ||
          (p.student?.student_number?.toLowerCase() || "").includes(q) ||
          (p.student?.class?.name?.toLowerCase() || "").includes(q)
        )
      : placements;
    return filtered.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name || "Siswa"} (NIS: ${p.student?.student_number || "-"}) — ${p.student?.class?.name || "Sekolah"}`,
    }));
  }, [placements]);

  const fetchTemplateOptions = useCallback(async ({ search: query }: { search: string }) => {
    const q = query.toLowerCase();
    const filtered = query
      ? templates.filter((t: CompanyAssessmentTemplate) => t.name.toLowerCase().includes(q))
      : templates;
    return filtered.map((t: CompanyAssessmentTemplate) => ({
      value: String(t.id),
      label: `${t.name} (${t.items?.length || 0} Kriteria)`,
    }));
  }, [templates]);

  useEffect(() => {
    if (!templateId) {
      replace([]);
      return;
    }
    if (selectedTemplate?.items) {
      replace(
        selectedTemplate.items.map((item: { id: number }) => ({
          template_item_id: item.id,
          score: 0,
        }))
      );
    }
  }, [templateId, selectedTemplate, replace]);

  const createAssessmentMutation = useCreateCompanyAssessmentMutation();

  const onSubmit = async (data: CompanyAssessmentInput) => {
    try {
      const payload = {
        internship_placement_id: data.internship_placement_id,
        company_assessment_template_id: Number(data.company_assessment_template_id),
        scores: data.scores.map(s => ({
          template_item_id: s.template_item_id,
          score: s.score,
        })),
        notes: data.notes || undefined,
      };
      await createAssessmentMutation.mutateAsync(payload);
      router.push("/dashboard/company/assessments");
    } catch (err: unknown) {
      console.error(err);
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/assessments">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Penilaian Industri Baru"
          subtitle="Isi skor evaluasi kinerja, kedisiplinan, dan aspek teknis siswa PKL sesuai rubrik perusahaan."
          backUrl="/dashboard/company/assessments"
          icon={Award}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-navy border-b border-border pb-3">
                1. Informasi Siswa & Rubrik Penilaian
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <AsyncSelect
                    label="Pilih Siswa Magang *"
                    placeholder="Ketik nama siswa atau NIS..."
                    value={placementId ? String(placementId) : ""}
                    initialLabel={placementLabel}
                    onChange={(val, opt) => {
                      setValue("internship_placement_id", Number(val) || 0, { shouldValidate: true });
                      setPlacementLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchPlacementOptions}
                    error={errors.internship_placement_id?.message}
                  />
                </div>

                <div>
                  <AsyncSelect
                    label="Pilih Template Rubrik Penilaian *"
                    placeholder="Ketik nama template rubrik..."
                    value={templateId}
                    initialLabel={templateLabel}
                    onChange={(val, opt) => {
                      setValue("company_assessment_template_id", val || "", { shouldValidate: true });
                      setTemplateLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchTemplateOptions}
                    error={errors.company_assessment_template_id?.message}
                  />
                </div>
              </div>
            </div>

            {templateId && (
              <div className="space-y-4 pt-2">
                <h3 className="text-base font-bold text-navy border-b border-border pb-3 flex items-center justify-between">
                  <span>2. Pengisian Skor Kriteria Penilaian</span>
                  {selectedTemplate && (
                    <span className="text-xs font-normal text-text-muted">
                      Template: <strong>{selectedTemplate.name}</strong>
                    </span>
                  )}
                </h3>

                {isLoadingTemplateDetail ? (
                  <div className="flex items-center justify-center py-8 text-text-muted text-sm">
                    <Loader2 className="animate-spin mr-2 h-5 w-5" /> Memuat kriteria aspek...
                  </div>
                ) : fields.length > 0 && selectedTemplate?.items ? (
                  <div className="space-y-3">
                    {fields.map((field, idx) => {
                      const itemData = selectedTemplate.items?.[idx];
                      const aspectName = itemData?.component_name || `Aspek #${idx + 1}`;
                      const weight = itemData?.weight || 0;
                      return (
                        <div
                          key={field.id}
                          className="p-4 rounded-lg border border-border bg-bg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-navy">
                              {idx + 1}. {aspectName}
                            </p>
                            <p className="text-xs text-text-muted">Bobot Nilai: {weight}%</p>
                          </div>

                          <div className="w-full sm:w-36">
                            <Input type="hidden" {...register(`scores.${idx}.template_item_id`, { valueAsNumber: true })} />
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              placeholder="Skor 0-100"
                              {...register(`scores.${idx}.score`, { valueAsNumber: true })}
                              error={errors.scores?.[idx]?.score?.message}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6 text-text-muted text-sm">
                    Template tidak memiliki aspek kriteria penilaian.
                  </div>
                )}
                {errors.scores?.root && (
                  <p className="text-danger text-xs font-semibold">{errors.scores.root.message}</p>
                )}
              </div>
            )}

            <div className="space-y-4 pt-2">
              <h3 className="text-base font-bold text-navy border-b border-border pb-3">
                3. Catatan Kesimpulan
              </h3>
              <Textarea
                label="Catatan (Opsional)"
                placeholder="Tuliskan catatan, evaluasi umum, atau kesimpulan performa siswa magang selama berada di perusahaan..."
                rows={4}
                {...register("notes")}
                error={errors.notes?.message}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/company/assessments")}
                disabled={createAssessmentMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={createAssessmentMutation.isPending || !placementId || !templateId}
                  isLoading={createAssessmentMutation.isPending}
                >
                  Simpan Penilaian
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
