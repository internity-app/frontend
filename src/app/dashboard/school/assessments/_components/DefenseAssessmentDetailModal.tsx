"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Loader2, User } from "lucide-react";
import { useDefenseAssessmentDetailQuery } from "@/hooks/queries/useDefenseAssessmentQueries";

interface DefenseAssessmentDetailModalProps {
  assessmentId: number | null;
  onClose: () => void;
}

export function DefenseAssessmentDetailModal({
  assessmentId,
  onClose,
}: DefenseAssessmentDetailModalProps) {
  const { data: detailData, isLoading } = useDefenseAssessmentDetailQuery(assessmentId);

  if (!assessmentId) return null;

  if (isLoading) {
    return (
      <Modal isOpen={!!assessmentId} onClose={onClose} title="Rincian Evaluasi Nilai Sidang Sekolah" size="lg">
        <div className="flex items-center justify-center p-8">
          <Loader2 className="animate-spin text-teal h-8 w-8" />
        </div>
      </Modal>
    );
  }

  if (!detailData) return null;

  const studentData = detailData.internship_placement?.student;
  const studentName = studentData?.full_name || "Siswa PKL";
  const studentNis = studentData?.student_number || "-";
  const templateName = detailData.school_assessment_template?.name || "Rubrik Sidang Sekolah";

  const scoresList = detailData.scores || [];

  return (
    <Modal
      isOpen={!!assessmentId}
      onClose={onClose}
      title="Rincian Evaluasi Nilai Sidang Sekolah"
      size="lg"
    >
      <div className="space-y-5 pt-1">
        {/* Profile Info Header */}
        <div className="p-4 rounded-lg bg-teal/10 border border-teal/20 flex items-center gap-3">
          <div className="p-2 bg-teal text-white rounded-full shrink-0">
            <User size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-navy">{studentName}</h4>
            <p className="text-xs text-text-muted font-mono">NIS: {studentNis} | Rubrik: {templateName}</p>
          </div>
          <div className="ml-auto">
            <Badge variant="success">
              Total Skor: {Number(detailData.total_score || 0).toFixed(1)} / 100
            </Badge>
          </div>
        </div>

        {/* Scores List */}
        {scoresList.length === 0 ? (
          <div className="text-center py-6 text-text-muted text-xs">
            Rincian skor aspek belum tersedia.
          </div>
        ) : (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div className="flex items-center justify-between pb-2 border-b border-border text-xs font-bold text-navy uppercase tracking-wider">
              <span>Aspek Penilaian</span>
              <span>Skor / 100</span>
            </div>
            {scoresList.map((s, idx) => {
              const itemScore = Number(s.score || 0);
              const aspectName = s.component_name || `Aspek #${idx + 1}`;
              const weight = s.weight;

              return (
                <div
                  key={s.id || idx}
                  className="p-3 bg-bg rounded-lg border border-border flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-navy">
                      {idx + 1}. {String(aspectName)}
                    </span>
                    {weight !== undefined && (
                      <span className="block text-[11px] text-text-muted">Bobot: {String(weight)}%</span>
                    )}
                    {s.notes && (
                      <div className="mt-1.5 p-2 bg-white rounded border border-border/50 text-text-muted">
                        <span className="font-semibold block text-[10px] uppercase tracking-wider mb-0.5">Catatan Penguji:</span>
                        <p className="leading-relaxed">{s.notes}</p>
                      </div>
                    )}
                  </div>
                  <span className="font-mono font-bold text-sm text-navy self-start pt-1">
                    {itemScore}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {(detailData?.notes) && (
          <div className="p-3 bg-amber/10 border border-amber/20 rounded-lg text-xs mt-4">
            <span className="font-bold text-amber block mb-1">Catatan Kesimpulan:</span>
            <p className="text-amber/90 leading-relaxed">{detailData?.notes}</p>
          </div>
        )}

        <div className="flex items-center justify-end pt-4 border-t border-border mt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
