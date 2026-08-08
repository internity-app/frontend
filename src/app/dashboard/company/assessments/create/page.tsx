"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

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

  // Selection States
  const [placementId, setPlacementId] = useState<string>("");
  const [placementLabel, setPlacementLabel] = useState<string>("");

  const [templateId, setTemplateId] = useState<string>("");
  const [templateLabel, setTemplateLabel] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState<AssessmentTemplate | null>(null);
  const [isLoadingTemplateDetail, setIsLoadingTemplateDetail] = useState(false);

  // Scores State: itemId -> score
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});


  // Fetch Placements Options
  const fetchPlacementOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page });
    const list = res.data?.data || [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name || "Siswa"} (NIS: ${p.student?.student_number || "-"}) — ${p.student?.class?.name || "Sekolah"}`,
      raw: p as unknown as Record<string, unknown>
    }));
  }, []);

  // Fetch Template Options
  const fetchTemplateOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await assessmentService.getCompanyTemplates({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((t: AssessmentTemplate) => ({
      value: String(t.id),
      label: `${t.name} (${t.items?.length || 0} Kriteria)`,
      raw: t as unknown as Record<string, unknown>
    }));
  }, []);

  // Fetch Template Detail when Template ID changes
  useEffect(() => {
    if (!templateId) {
      setSelectedTemplate(null);
      setScoresMap({});
      return;
    }
    const loadDetail = async () => {
      try {
        setIsLoadingTemplateDetail(true);
        const res = await assessmentService.getCompanyTemplateById(templateId);
        const tpl = res.data?.data || (res.data as unknown as AssessmentTemplate);
        setSelectedTemplate(tpl);
        
        // Initialize scoresMap with 0 for each template item
        const initialMap: Record<number, number> = {};
        if (tpl?.items) {
          tpl.items.forEach((item) => {
            initialMap[item.id] = 0;
          });
        }
        setScoresMap(initialMap);
      } catch (err) {
        console.error(err);
        toast.error("Gagal memuat detail kriteria template penilaian.");
      } finally {
        setIsLoadingTemplateDetail(false);
      }
    };
    loadDetail();
  }, [templateId]);

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap((prev) => ({ ...prev, [itemId]: num }));
  };

  const createAssessmentMutation = useCreateCompanyAssessmentMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementId) {
      toast.error("Pilih siswa magang yang akan dinilai.");
      return;
    }
    if (!templateId || !selectedTemplate || !selectedTemplate.items || selectedTemplate.items.length === 0) {
      toast.error("Pilih template rubrik penilaian industri.");
      return;
    }

    const scoresArray = selectedTemplate.items.map((item) => ({
      template_item_id: item.id,
      score: scoresMap[item.id] ?? 0,
    }));

    try {
      await createAssessmentMutation.mutateAsync({
        internship_placement_id: Number(placementId),
        company_assessment_template_id: Number(templateId),
        scores: scoresArray,
      });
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
          <form noValidate onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-navy border-b border-border pb-3">
                1. Informasi Siswa & Rubrik Penilaian
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <AsyncSelect
                    label="Pilih Siswa Magang *"
                    placeholder="Ketik nama siswa atau NIS..."
                    value={placementId}
                    initialLabel={placementLabel}
                    onChange={(val, opt) => {
                      setPlacementId(val);
                      setPlacementLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchPlacementOptions}
                  />
                </div>

                <div>
                  <AsyncSelect
                    label="Pilih Template Rubrik Penilaian *"
                    placeholder="Ketik nama template rubrik..."
                    value={templateId}
                    initialLabel={templateLabel}
                    onChange={(val, opt) => {
                      setTemplateId(val);
                      setTemplateLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchTemplateOptions}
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
                    <span className="text-xs font-normal text-muted-foreground">
                      Template: <strong>{selectedTemplate.name}</strong>
                    </span>
                  )}
                </h3>

                {isLoadingTemplateDetail ? (
                  <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
                    <Loader2 className="animate-spin mr-2 h-5 w-5" /> Memuat kriteria aspek...
                  </div>
                ) : selectedTemplate && selectedTemplate.items && selectedTemplate.items.length > 0 ? (
                  <div className="space-y-3">
                    {selectedTemplate.items.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-lg border border-border bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-navy">
                            {idx + 1}. {item.aspect || item.component_name || item.name || `Aspek #${item.id}`}
                          </p>
                          <p className="text-xs text-muted-foreground">Bobot Nilai: {item.weight}%</p>
                        </div>

                        <div className="w-full sm:w-36">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={scoresMap[item.id] ?? 0}
                            onChange={(e) => handleScoreChange(item.id, e.target.value)}
                            placeholder="Skor 0-100"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    Template tidak memiliki aspek kriteria penilaian.
                  </div>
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
