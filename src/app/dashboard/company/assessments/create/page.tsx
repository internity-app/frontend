"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Save, Award, Loader2 } from "lucide-react";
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

import { useCompanyAssessmentTemplateDetailQuery } from "@/hooks/queries/company/assessmentTemplatesQueries";
import { useCreateCompanyAssessmentMutation } from "@/hooks/mutations/company/assessmentsMutations";
import {
  useCompanyAllocationOptionsFetcher,
  useCompanyTemplateOptionsFetcher,
} from "@/hooks/queries/global/selectOptionsQueries";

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
      company_assessment_template_id: 0,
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

  const { data: selectedAssessmentTemplate, isLoading: isLoadingAssessmentTemplateDetail } = useCompanyAssessmentTemplateDetailQuery(
    templateId ? Number(templateId) : null,
    Boolean(templateId)
  );

  const fetchPlacementOptions = useCompanyAllocationOptionsFetcher({ status: "Active" });
  const fetchTemplateOptions = useCompanyTemplateOptionsFetcher();

  useEffect(() => {
    if (!templateId) {
      replace([]);
      return;
    }
    if (selectedAssessmentTemplate?.items) {
      replace(
        selectedAssessmentTemplate.items.map((item: { id: number }) => ({
          template_item_id: item.id,
          score: 0,
        }))
      );
    }
  }, [templateId, selectedAssessmentTemplate, replace]);

  const createAssessmentMutation = useCreateCompanyAssessmentMutation();

  const onSubmit = async (data: CompanyAssessmentInput) => {
    try {
      const payload = {
        internship_placement_id: data.internship_placement_id,
        company_assessment_template_id: data.company_assessment_template_id,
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

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-navy-internity border-b border-slate-200 pb-3">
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
                    value={templateId ? String(templateId) : ""}
                    initialLabel={templateLabel}
                    onChange={(val, opt) => {
                      setValue("company_assessment_template_id", Number(val) || 0, { shouldValidate: true });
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
                <h3 className="text-base font-bold text-navy-internity border-b border-slate-200 pb-3 flex items-center justify-between">
                  <span>2. Pengisian Skor Kriteria Penilaian</span>
                  {selectedAssessmentTemplate && (
                    <span className="text-xs font-normal text-slate-500">
                      Template: <strong>{selectedAssessmentTemplate.name}</strong>
                    </span>
                  )}
                </h3>

                {isLoadingAssessmentTemplateDetail ? (
                  <div className="flex items-center justify-center py-8 text-slate-500 text-sm">
                    <Loader2 className="animate-spin mr-2 h-5 w-5" /> Memuat kriteria aspek...
                  </div>
                ) : fields.length > 0 && selectedAssessmentTemplate?.items ? (
                  <div className="space-y-3">
                    {fields.map((field, idx) => {
                      const itemData = selectedAssessmentTemplate.items?.[idx];
                      const aspectName = itemData?.component_name || `Aspek #${idx + 1}`;
                      const weight = itemData?.weight || 0;
                      return (
                        <div
                          key={field.id}
                          className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-navy-internity">
                              {idx + 1}. {aspectName}
                            </p>
                            <p className="text-xs text-slate-500">Bobot Nilai: {weight}%</p>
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
                  <div className="text-center py-6 text-slate-500 text-sm">
                    Template tidak memiliki aspek kriteria penilaian.
                  </div>
                )}
                {errors.scores?.root && (
                  <p className="text-red-600 text-xs font-semibold">{errors.scores.root.message}</p>
                )}
              </div>
            )}

            <div className="space-y-4 pt-2">
              <h3 className="text-base font-bold text-navy-internity border-b border-slate-200 pb-3">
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

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/company/assessments")}
                disabled={createAssessmentMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  disabled={createAssessmentMutation.isPending || !placementId || !templateId}
                  isLoading={createAssessmentMutation.isPending}
                >
                <Save size={14} />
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
