"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAssessmentSchema, CompanyAssessmentInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { toast } from "@/lib/toast";
import { placementService, assessmentService } from "@/services";
import { AssessmentTemplate, InternshipPlacement } from "@/types";
import { useCreateCompanyAssessmentMutation } from "@/hooks/mutations/useCompanyAssessmentMutations";

export default function CreateCompanyAssessmentPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canCreate = hasPermission("industry-assessments:create");

  useEffect(() => {
    setHeaderTitle("Tambah Penilaian Industri");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [placementLabel, setPlacementLabel] = useState<string>("");
  const [templateLabel, setTemplateLabel] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState<AssessmentTemplate | null>(null);
  const [isLoadingTemplateDetail, setIsLoadingTemplateDetail] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<CompanyAssessmentInput>({
    resolver: zodResolver(companyAssessmentSchema),
    defaultValues: {
      internship_placement_id: 0,
      company_assessment_template_id: "",
      scores: [],
    },
  });

  const { fields, replace } = useFieldArray({
    control,
    name: "scores",
  });

  const placementId = watch("internship_placement_id");
  const templateId = watch("company_assessment_template_id");

  // Fetch Placements Options
  const fetchPlacementOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page });
    const list = res.data?.data || [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name || "Siswa"} (NIS: ${p.student?.student_number || "-"}) — ${p.student?.class?.name || "Sekolah"}`,
    }));
  }, []);

  // Fetch Template Options
  const fetchTemplateOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await assessmentService.getCompanyTemplates({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((t: AssessmentTemplate) => ({
      value: String(t.id),
      label: `${t.name} (${t.items?.length || 0} Kriteria)`,
    }));
  }, []);

  // Fetch Template Detail when Template ID changes
  useEffect(() => {
    if (!templateId) {
      setSelectedTemplate(null);
      replace([]);
      return;
    }
    const loadDetail = async () => {
      try {
        setIsLoadingTemplateDetail(true);
        const res = await assessmentService.getCompanyTemplateById(templateId);
        const tpl = res.data;
        setSelectedTemplate(tpl);
        
        if (tpl?.items) {
          replace(
            tpl.items.map((item: any) => ({
              template_item_id: item.id,
              score: 0,
            }))
          );
        } else {
          replace([]);
        }
      } catch (err) {
        console.error(err);
        toast.error("Gagal memuat detail kriteria template penilaian.");
      } finally {
        setIsLoadingTemplateDetail(false);
      }
    };
    loadDetail();
  }, [templateId, replace]);

  const createAssessmentMutation = useCreateCompanyAssessmentMutation();

  const onSubmit = async (data: CompanyAssessmentInput) => {
    try {
      await createAssessmentMutation.mutateAsync(data);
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

            {/* Form Skor per Kriteria */}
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
                      const aspectName = itemData?.name || itemData?.component_name || itemData?.aspect || `Aspek #${idx + 1}`;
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
                            <input type="hidden" {...register(`scores.${idx}.template_item_id`, { valueAsNumber: true })} />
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
