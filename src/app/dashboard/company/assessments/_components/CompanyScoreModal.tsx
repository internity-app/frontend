"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAssessmentSchema, CompanyAssessmentInput } from "@/schemas";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Button from "@/components/ui/Button";
import { toast } from "@/lib/toast";
import { Save, Layers } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { InternshipPlacement, AssessmentTemplate, AssessmentTemplateItem } from "@/types";

interface CompanyScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    internship_placement_id: number;
    company_assessment_template_id: number;
    scores: { template_item_id: number; score: number }[];
  }) => Promise<void>;
  selectedPlacement: InternshipPlacement | null;
  selectedTemplateId: string;
  setSelectedTemplateId: React.Dispatch<React.SetStateAction<string>>;
  selectedTemplate: AssessmentTemplate | undefined;
  templatesList: AssessmentTemplate[];
  setTemplatesList: React.Dispatch<React.SetStateAction<AssessmentTemplate[]>>;
  scoresMap: Record<number, number>;
  setScoresMap: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  fetchTemplateOptions: (query: string) => Promise<{ value: string; label: string; raw: Record<string, unknown> }[]>;
  isSubmitPending: boolean;
  canCreate: boolean;
  canUpdate: boolean;
}

export function CompanyScoreModal({
  isOpen,
  onClose,
  onSubmit,
  selectedPlacement,
  selectedTemplateId,
  setSelectedTemplateId,
  selectedTemplate,
  setTemplatesList,
  scoresMap,
  setScoresMap,
  fetchTemplateOptions,
  isSubmitPending,
  canCreate,
  canUpdate,
}: CompanyScoreModalProps) {
  const {
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyAssessmentInput>({
    resolver: zodResolver(companyAssessmentSchema),
    defaultValues: {
      internship_placement_id: selectedPlacement?.id || 0,
      company_assessment_template_id: selectedTemplateId,
      scores: [],
    },
  });

  useEffect(() => {
    if (selectedPlacement) {
      setValue("internship_placement_id", selectedPlacement.id);
    }
  }, [selectedPlacement, setValue]);

  useEffect(() => {
    setValue("company_assessment_template_id", selectedTemplateId);
  }, [selectedTemplateId, setValue]);

  if (!isOpen || !selectedPlacement) return null;

  const items = selectedTemplate?.items || [];

  const handleFormSubmit = async () => {
    if (!selectedTemplateId || !selectedTemplate) {
      toast.info("Silakan pilih standar template penilaian PKL terlebih dahulu.");
      return;
    }

    if (items.length === 0) {
      toast.info("Template yang dipilih belum memiliki item kriteria aspek.");
      return;
    }

    for (const item of items) {
      if (scoresMap[item.id] === undefined || scoresMap[item.id] === null) {
        toast.info(`Skor untuk aspek '${item.component_name || item.aspect || item.name}' wajib diisi.`);
        return;
      }
    }

    const payload = {
      internship_placement_id: selectedPlacement.id,
      company_assessment_template_id: Number(selectedTemplateId),
      scores: items.map((i: AssessmentTemplateItem) => ({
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
      title={`Penilaian Evaluasi PKL: ${selectedPlacement.student?.full_name || "Siswa"}`}
      size="lg"
    >
      <form noValidate onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 space-y-2">
          <AsyncSelect
            label="Pilih Standar Template PKL untuk Siswa ini *"
            placeholder="Ketik untuk mencari template rubrik..."
            value={selectedTemplateId}
            initialLabel={selectedTemplate ? `${selectedTemplate.name} (${selectedTemplate.items?.length || 0} Aspek Kriteria)` : ""}
            onChange={(val, opt) => {
              setSelectedTemplateId(val);
              if (opt?.raw) {
                const t = opt.raw as unknown as AssessmentTemplate;
                setTemplatesList((prev) => {
                  if (prev.some((exist) => String(exist.id) === String(t.id))) return prev;
                  return [...prev, t];
                });
              }
              setScoresMap({});
            }}
            fetchOptions={fetchTemplateOptions}
            error={errors.company_assessment_template_id?.message}
          />
          <p className="text-xs text-zinc-500">
            Template ini akan direkam langsung ke riwayat nilai evaluasi industri siswa.
          </p>
        </div>

        {selectedTemplate ? (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                Kriteria Aspek Penilaian ({selectedTemplate.items?.length || 0} Aspek)
              </span>
              <span className="text-xs font-semibold text-zinc-500">Rentang Skor: 0 - 100</span>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {selectedTemplate.items?.map((item: AssessmentTemplateItem, idx: number) => (
                <div key={item.id} className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                      <span className="text-blue-600">#{idx + 1}</span> {item.component_name || item.aspect || item.name}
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
          <div className="py-8 text-center border-2 border-dashed border-zinc-200 rounded-lg text-zinc-400 text-xs">
            <Layers size={28} className="mx-auto mb-2 opacity-50" />
            Silakan pilih salah satu template kriteria di atas untuk memunculkan form nilai.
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
              disabled={isSubmitPending || !selectedTemplateId}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              {isSubmitPending ? "Menyimpan Nilai..." : "Simpan Nilai Evaluasi PKL"}
            </Button>
          </PermissionGate>
        </div>
      </form>
    </Modal>
  );
}
