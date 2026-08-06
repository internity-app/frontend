"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2, AlertCircle } from "lucide-react";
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
import { getErrorMessage } from "@/lib/utils";

export default function CreateDefenseAssessmentPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canCreate = hasPermission("sidang-assessments:create");

  useEffect(() => {
    setHeaderTitle("Tambah Penilaian Sidang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [placementId, setPlacementId] = useState<string>("");
  const [placementLabel, setPlacementLabel] = useState<string>("");

  const [selectedTemplate, setSelectedTemplate] = useState<AssessmentTemplate | null>(null);
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(false);

  // Scores State: itemId -> score
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Placements Options (Siswa Magang Aktif)
  const fetchPlacementOptions = useCallback(async (query: string) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name || "Siswa"} (NIS: ${p.student?.student_number || "-"}) — ${p.student?.class?.name || "Sekolah"}`,
      raw: p as unknown as Record<string, unknown>
    }));
  }, []);

  // When placement changes, automatically resolve its assigned School Assessment Template
  const handlePlacementSelect = async (val: string, rawPlacement?: InternshipPlacement) => {
    setPlacementId(val);
    setSelectedTemplate(null);
    setScoresMap({});

    if (!val || !rawPlacement) return;

    try {
      setIsLoadingTemplate(true);
      // Check if placement directly has embedded school_assessment_template
      let tpl: AssessmentTemplate | null = rawPlacement.school_assessment_template || null;

      // If not embedded, but template ID exists, fetch template details
      const templateId = rawPlacement.school_assessment_template_id || tpl?.id;
      if (templateId) {
        const res = await assessmentService.getSchoolTemplateById(templateId);
        tpl = res.data?.data || (res.data as unknown as AssessmentTemplate);
      }

      // If still no template found on placement object, fetch single placement detail
      if (!tpl) {
        const pRes = await placementService.getPlacementById(val);
        const pDetail = pRes.data?.data || (pRes.data as unknown as InternshipPlacement);
        tpl = pDetail?.school_assessment_template || null;
        if (!tpl && pDetail?.school_assessment_template_id) {
          const tRes = await assessmentService.getSchoolTemplateById(pDetail.school_assessment_template_id);
          tpl = tRes.data?.data || (tRes.data as unknown as AssessmentTemplate);
        }
      }

      if (tpl) {
        setSelectedTemplate(tpl);
        const initialMap: Record<number, number> = {};
        if (tpl.items) {
          tpl.items.forEach((item) => {
            initialMap[item.id] = 0;
          });
        }
        setScoresMap(initialMap);
      } else {
        toast.error("Siswa ini belum memiliki Template Rubrik Sidang yang ditentukan pada data penempatan.");
      }
    } catch (err) {
      console.error("Gagal memuat template sidang penempatan:", err);
      toast.error("Gagal memuat rubrik penilaian sidang untuk siswa yang dipilih.");
    } finally {
      setIsLoadingTemplate(false);
    }
  };

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap((prev) => ({ ...prev, [itemId]: num }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementId) {
      toast.error("Pilih siswa magang yang akan dinilai.");
      return;
    }
    if (!selectedTemplate || !selectedTemplate.items || selectedTemplate.items.length === 0) {
      toast.error("Template rubrik penilaian sidang tidak ditemukan untuk siswa ini.");
      return;
    }

    const scoresArray = selectedTemplate.items.map((item) => ({
      template_item_id: item.id,
      score: scoresMap[item.id] ?? 0,
    }));

    try {
      setIsSubmitting(true);
      // Backend automatically maps placement and template via SubmitSchoolAssessmentRequest
      await assessmentService.createSchoolAssessment({
        internship_placement_id: Number(placementId),
        scores: scoresArray,
      });
      toast.success("Penilaian sidang berhasil disimpan.");
      router.push("/dashboard/assessments/defense");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/assessments/defense">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Penilaian Sidang Baru"
          subtitle="Isi skor evaluasi presentasi, pemahaman materi, dan laporan sidang PKL siswa."
          backUrl="/dashboard/assessments/defense"
          icon={Award}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-navy border-b border-border pb-3">
                1. Pilih Siswa PKL (Penempatan)
              </h3>

              <div className="max-w-xl">
                <AsyncSelect
                  label="Pilih Siswa Magang *"
                  placeholder="Ketik nama siswa atau NIS..."
                  value={placementId}
                  initialLabel={placementLabel}
                  onChange={(val, opt) => {
                    setPlacementLabel(opt?.label || "");
                    handlePlacementSelect(val, opt?.raw as unknown as InternshipPlacement);
                  }}
                  fetchOptions={fetchPlacementOptions}
                />
              </div>
            </div>

            {/* Form Skor per Kriteria dari Template Otomatis Siswa */}
            {placementId && (
              <div className="space-y-4 pt-2">
                <h3 className="text-base font-bold text-navy border-b border-border pb-3 flex items-center justify-between">
                  <span>2. Pengisian Skor Kriteria Penilaian Sidang</span>
                  {selectedTemplate && (
                    <span className="text-xs font-normal text-muted-foreground">
                      Template Rubrik Jurusan: <strong>{selectedTemplate.name}</strong>
                    </span>
                  )}
                </h3>

                {isLoadingTemplate ? (
                  <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
                    <Loader2 className="animate-spin mr-2 h-5 w-5" /> Memuat rubrik penilaian jurusan siswa...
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
                  <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-800 text-sm">
                    <AlertCircle size={20} className="text-amber-600 shrink-0" />
                    <span>
                      Siswa ini belum memiliki Template Rubrik Penilaian Sidang yang terpasang pada jurusan/penempatannya. Silakan hubungi Kaprog / Admin Sekolah.
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/assessments/defense")}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={isSubmitting || !placementId || !selectedTemplate || !selectedTemplate.items?.length}
                  isLoading={isSubmitting}
                >
                  Simpan Penilaian Sidang
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
