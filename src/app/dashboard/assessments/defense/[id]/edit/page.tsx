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
import { useUpdateDefenseAssessmentMutation } from "@/hooks/mutations/useDefenseAssessmentMutations";
import { useDefenseAssessmentDetailQuery } from "@/hooks/queries/useDefenseAssessmentQueries";
import { useParams } from "next/navigation";

export default function EditDefenseAssessmentPage() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const updateDefenseAssessmentMutation = useUpdateDefenseAssessmentMutation();
  const { data: assessmentData, isLoading: isLoadingDetail } = useDefenseAssessmentDetailQuery(id);

  const canUpdate = hasPermission("sidang-assessments:update");

  useEffect(() => {
    setHeaderTitle("Ubah Penilaian Sidang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [placementId, setPlacementId] = useState<string>("");
  const [placementLabel, setPlacementLabel] = useState<string>("");

  const [selectedTemplate, setSelectedTemplate] = useState<AssessmentTemplate | null>(null);
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(false);

  // Scores State: itemId -> score
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});
  // Notes State: itemId -> notes
  const [itemNotesMap, setItemNotesMap] = useState<Record<number, string>>({});
  // General Notes State
  const [generalNotes, setGeneralNotes] = useState("");





  // Pre-fill data when assessmentData is loaded
  useEffect(() => {
    if (assessmentData) {
      const placementIdStr = String(assessmentData.internship_placement?.id || assessmentData.internship_placement_id);
      setPlacementId(placementIdStr !== "undefined" ? placementIdStr : "");
      const student = assessmentData.internship_placement?.student;
      setPlacementLabel(student ? `${student.full_name || "Siswa"} (NIS: ${student.student_number || "-"})` : "Siswa PKL");

      let template = null;
      if (assessmentData.school_assessment_template) {
        template = { ...assessmentData.school_assessment_template };
        // If items are not eager-loaded or empty, reconstruct them from scores
        if ((!template.items || template.items.length === 0) && assessmentData.scores) {
          template.items = assessmentData.scores.map((s: any) => ({
            id: s.school_assessment_template_item_id,
            component_name: s.component_name,
            weight: s.weight,
          }));
        }
        setSelectedTemplate(template);
      }

      const initialScoreMap: Record<number, number> = {};
      const initialNotesMap: Record<number, string> = {};
      
      const reconstructedItems = template?.items || assessmentData.school_assessment_template?.items;
      
      // Initialize with template items if available
      if (reconstructedItems) {
        reconstructedItems.forEach((item: any) => {
          initialScoreMap[item.id] = 0;
          initialNotesMap[item.id] = "";
        });
      }

      // Pre-fill with existing scores
      if (assessmentData.scores) {
        assessmentData.scores.forEach((s) => {
          if (s.school_assessment_template_item_id) {
            initialScoreMap[s.school_assessment_template_item_id] = s.score;
            initialNotesMap[s.school_assessment_template_item_id] = s.notes || "";
          }
        });
      }

      setScoresMap(initialScoreMap);
      setItemNotesMap(initialNotesMap);
      setGeneralNotes(assessmentData.notes || "");
    }
  }, [assessmentData]);

  const handleScoreChange = (itemId: number, value: number) => {
    const validVal = Math.min(100, Math.max(0, value));
    setScoresMap((prev) => ({ ...prev, [itemId]: validVal }));
  };

  const handleItemNoteChange = (itemId: number, value: string) => {
    setItemNotesMap((prev) => ({ ...prev, [itemId]: value }));
  };

  // Calculate weighted final score preview
  const calculatedFinalScore = selectedTemplate?.items
    ? selectedTemplate.items.reduce((acc, item) => {
        const score = scoresMap[item.id] || 0;
        return acc + (score * (item.weight || 0)) / 100;
      }, 0)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!placementId) {
      toast.info("Silakan pilih siswa yang akan dinilai.");
      return;
    }
    if (!selectedTemplate) {
      toast.info("Siswa belum memiliki rubrik penilaian sidang.");
      return;
    }

    const detailsPayload = Object.entries(scoresMap).map(([itemId, score]) => ({
      template_item_id: Number(itemId),
      score: Number(score),
      notes: itemNotesMap[Number(itemId)] || null,
    }));

    const payload = {
      internship_placement_id: Number(placementId),
      school_assessment_template_id: selectedTemplate.id,
      scores: detailsPayload,
      notes: generalNotes || null,
    };

    try {
      await updateDefenseAssessmentMutation.mutateAsync({ id, payload });
      router.push("/dashboard/assessments/defense");
    } catch (err: unknown) {
      console.error("Gagal menyimpan nilai sidang:", err);
    }
  };

  if (isLoadingDetail) {
    return (
      <div className="flex items-center justify-center h-64 text-text-muted text-sm gap-2">
        <Loader2 size={24} className="animate-spin" />
        <span>Memuat data penilaian...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/assessments/defense">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Ubah Penilaian Sidang & Ujian Laporan PKL"
          subtitle="Ubah nilai penguji sekolah berdasarkan performa presentasi & tanya jawab siswa."
          backUrl="/dashboard/assessments/defense"
          icon={Award}
        />

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
              Identitas Peserta Sidang
            </h3>

            <div className="space-y-1.5 max-w-xl">
              <label className="block text-sm font-semibold text-navy">
                Siswa PKL yang Dinilai
              </label>
              <div className="p-3 bg-bg rounded-lg border border-border flex items-center gap-3">
                <div className="p-2 bg-teal/10 text-teal rounded-full shrink-0">
                  <Award size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-navy">{placementLabel}</h4>
                </div>
              </div>
            </div>
          </div>

          {/* Template Criteria & Score Inputs */}
          {isLoadingTemplate ? (
            <div className="rounded-lg border border-border bg-white p-12 text-center text-text-muted flex flex-col items-center justify-center gap-2">
              <Loader2 size={24} className="animate-spin text-navy" />
              <span className="text-xs font-medium">Memuat rubrik penilaian sidang untuk siswa ini...</span>
            </div>
          ) : selectedTemplate ? (
            <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                    {selectedTemplate.name}
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Isi nilai rentang 0 - 100 untuk setiap aspek penilaian sidang di bawah ini.
                  </p>
                </div>

                <div className="flex items-center gap-2 px-4 py-2 bg-teal/10 text-teal rounded-lg border border-teal/20">
                  <span className="text-xs font-semibold">Estimasi Nilai Akhir:</span>
                  <span className="text-base font-bold">{calculatedFinalScore.toFixed(2)}</span>
                </div>
              </div>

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
                          value={scoresMap[item.id] ?? 0}
                          onChange={(e) => handleScoreChange(item.id, Number(e.target.value))}
                        />
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <label className="block text-xs font-semibold text-text-muted mb-1">
                        Catatan Aspek (Opsional)
                      </label>
                    <textarea
                      rows={2}
                      className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-navy placeholder:text-text-muted focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy transition-colors"
                      placeholder="Catatan tambahan untuk aspek ini..."
                      value={itemNotesMap[item.id] ?? ""}
                      onChange={(e) => handleItemNoteChange(item.id, e.target.value)}
                    />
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
                  value={generalNotes}
                  onChange={(e) => setGeneralNotes(e.target.value)}
                />
              </div>
            </div>
          ) : placementId ? (
            <div className="rounded-lg border border-amber/20 bg-amber/10 p-6 text-amber flex items-start gap-3">
              <AlertCircle size={20} className="shrink-0 mt-0.5 text-amber" />
              <div>
                <h4 className="text-sm font-bold">Rubrik Penilaian Sidang Belum Ditentukan</h4>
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
              onClick={() => router.push("/dashboard/assessments/defense")}
              disabled={updateDefenseAssessmentMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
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
