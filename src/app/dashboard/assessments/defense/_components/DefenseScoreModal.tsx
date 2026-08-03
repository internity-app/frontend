"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defenseAssessmentSchema, DefenseAssessmentInput } from "@/schemas";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { toast } from "@/lib/toast";
import { Save } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { InternshipPlacement, AssessmentTemplate, AssessmentTemplateItem } from "@/types";

interface DefenseScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    internship_placement_id: number;
    school_assessment_template_id: number;
    scores: { template_item_id: number; score: number }[];
  }) => Promise<void>;
  selectedPlacement: InternshipPlacement | null;
  templateDetail: AssessmentTemplate | null;
  isLoadingTemplateDetail: boolean;
  isLoadingScores: boolean;
  scoresMap: Record<number, number>;
  setScoresMap: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  isSubmitPending: boolean;
  canCreate: boolean;
  canUpdate: boolean;
}

export function DefenseScoreModal({
  isOpen,
  onClose,
  onSubmit,
  selectedPlacement,
  templateDetail,
  isLoadingTemplateDetail,
  isLoadingScores,
  scoresMap,
  setScoresMap,
  isSubmitPending,
  canCreate,
  canUpdate,
}: DefenseScoreModalProps) {
  const templateId = selectedPlacement?.school_assessment_template?.id || selectedPlacement?.school_assessment_template_id;

  const {
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DefenseAssessmentInput>({
    resolver: zodResolver(defenseAssessmentSchema),
    defaultValues: {
      internship_placement_id: selectedPlacement?.id || 0,
      school_assessment_template_id: Number(templateId) || 0,
      scores: [],
    },
  });

  useEffect(() => {
    if (selectedPlacement && templateId) {
      setValue("internship_placement_id", selectedPlacement.id);
      setValue("school_assessment_template_id", Number(templateId));
    }
  }, [selectedPlacement, templateId, setValue]);

  if (!isOpen || !selectedPlacement) return null;

  const rawItems = templateDetail?.items || (templateDetail as unknown as Record<string, unknown>)?.template_items || [];
  const itemsList = (Array.isArray(rawItems) ? rawItems : []) as AssessmentTemplateItem[];

  const handleFormSubmit = async () => {
    if (!templateId) {
      toast.info("Placement siswa tidak memiliki Template Penilaian Sidang yang valid.");
      return;
    }

    if (itemsList.length === 0) {
      toast.info("Template sidang belum memiliki kriteria aspek.");
      return;
    }

    for (const item of itemsList) {
      if (scoresMap[item.id] === undefined || scoresMap[item.id] === null) {
        const aspectName = item.aspect || item.component_name || (item as unknown as Record<string, unknown>).name || `Aspek #${item.id}`;
        toast.info(`Skor untuk aspek '${aspectName}' wajib diisi.`);
        return;
      }
    }

    const payload = {
      internship_placement_id: selectedPlacement.id,
      school_assessment_template_id: Number(templateId),
      scores: itemsList.map((i: AssessmentTemplateItem) => ({
        template_item_id: i.id,
        score: Number(scoresMap[i.id]) || 0,
      })),
    };

    await onSubmit(payload);
  };

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap((prev) => ({ ...prev, [itemId]: num }));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Input Nilai Sidang PKL: ${selectedPlacement.student?.full_name || "Siswa"}`}
      size="lg"
    >
      <form noValidate onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs space-y-1">
          <span className="font-bold text-zinc-900 block">
            Template Penilaian Sidang: {selectedPlacement.school_assessment_template?.name || selectedPlacement.assessment_template?.name || "Standard Sekolah"}
          </span>
          <span className="text-zinc-500 block">
            Program Keahlian: {selectedPlacement.student?.class?.major?.name || selectedPlacement.student?.major?.name || templateDetail?.major?.name || "-"}
          </span>
        </div>

        {isLoadingTemplateDetail || isLoadingScores ? (
          <div className="py-8 text-center text-xs text-zinc-400">
            Memuat item kriteria sidang dan nilai...
          </div>
        ) : itemsList.length > 0 ? (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                Kriteria Aspek Sidang ({itemsList.length} Aspek)
              </span>
              <span className="text-xs font-semibold text-zinc-500">Rentang Skor: 0 - 100</span>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {itemsList.map((item: AssessmentTemplateItem, idx: number) => (
                <div key={item.id} className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                      <span className="text-blue-600">#{idx + 1}</span>{" "}
                      {String(item.component_name || item.aspect || (item as unknown as Record<string, unknown>).name || `Aspek #${item.id}`)}
                    </span>
                    <span className="text-xs text-zinc-500 block">
                      Bobot Persentase: <strong className="text-zinc-700">{item.weight}%</strong>
                    </span>
                  </div>

                  <div className="w-full md:w-32 flex items-center gap-2 shrink-0">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={scoresMap[item.id] !== undefined ? String(scoresMap[item.id]) : ""}
                      onChange={(e) => handleScoreChange(item.id, e.target.value)}
                      placeholder="Nilai (0-100)"
                      className="bg-white font-bold text-center text-sm"
                    />
                    <span className="text-xs font-bold text-zinc-400">/ 100</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-red-500">
            Gagal memuat kriteria aspek template sidang.
          </div>
        )}

        <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitPending}
          >
            Batal
          </Button>
          <PermissionGate canAccess={canCreate || canUpdate}>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSubmitPending || !templateDetail}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              {isSubmitPending ? "Menyimpan..." : "Simpan Nilai Sidang"}
            </Button>
          </PermissionGate>
        </div>
      </form>
    </Modal>
  );
}
