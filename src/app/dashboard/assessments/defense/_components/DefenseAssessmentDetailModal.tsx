"use client";

import React, { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Loader2, User } from "lucide-react";
import { SchoolAssessment, InternshipPlacement } from "@/types";
import { assessmentService } from "@/services";

interface DefenseAssessmentDetailModalProps {
  assessment: SchoolAssessment | null;
  onClose: () => void;
}

export function DefenseAssessmentDetailModal({
  assessment,
  onClose,
}: DefenseAssessmentDetailModalProps) {
  const [detailData, setDetailData] = useState<SchoolAssessment | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!assessment) {
      setDetailData(null);
      return;
    }

    const fetchDetail = async () => {
      try {
        setIsLoading(true);
        const res = await assessmentService.getSchoolAssessmentById(assessment.id);
        const fetched = res.data?.data || (res.data as unknown as SchoolAssessment);
        setDetailData(fetched);
      } catch (err) {
        console.error(err);
        setDetailData(assessment);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDetail();
  }, [assessment]);

  if (!assessment) return null;

  const placement = assessment.internship_placement as InternshipPlacement | undefined;
  const studentData = placement?.student || (assessment as unknown as { student?: { full_name?: string; student_number?: string } }).student;
  const studentName = studentData?.full_name || (assessment as unknown as Record<string, string>).student_name || "Siswa PKL";
  const studentNis = studentData?.student_number || "-";
  const templateName =
    (assessment as unknown as { school_assessment_template?: { name?: string } }).school_assessment_template?.name ||
    (assessment as unknown as Record<string, string>).template_name ||
    "Rubrik Sidang Sekolah";

  const scoresList = detailData?.scores || assessment.scores || [];

  return (
    <Modal
      isOpen={Boolean(assessment)}
      onClose={onClose}
      title="Rincian Evaluasi Nilai Sidang Sekolah"
      size="lg"
    >
      <div className="space-y-5 pt-1">
        {/* Profile Info Header */}
        <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-100 flex items-center gap-3">
          <div className="p-2 bg-emerald-600 text-white rounded-full shrink-0">
            <User size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900">{studentName}</h4>
            <p className="text-xs text-zinc-500 font-mono">NIS: {studentNis} | Rubrik: {templateName}</p>
          </div>
          <div className="ml-auto">
            <Badge variant="success">
              Total Skor: {Number(assessment.total_score || 0).toFixed(1)} / 100
            </Badge>
          </div>
        </div>

        {/* Scores List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-zinc-400 text-xs">
            <Loader2 className="animate-spin mr-2 h-5 w-5" /> Memuat rincian skor aspek...
          </div>
        ) : scoresList.length === 0 ? (
          <div className="text-center py-6 text-zinc-400 text-xs">
            Rincian skor aspek belum tersedia.
          </div>
        ) : (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100 text-xs font-bold text-zinc-900 uppercase tracking-wider">
              <span>Aspek Penilaian</span>
              <span>Skor / 100</span>
            </div>
            {scoresList.map((s, idx) => {
              const itemScore = Number(s.score || 0);
              const templateItem = (s.template_item || (s as unknown as Record<string, unknown>).school_assessment_template_item) as Record<string, unknown> | undefined;
              const aspectName = templateItem?.aspect || templateItem?.component_name || templateItem?.name || `Aspek #${idx + 1}`;
              const weight = templateItem?.weight;

              return (
                <div
                  key={s.id || idx}
                  className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-zinc-900">
                      {idx + 1}. {String(aspectName)}
                    </span>
                    {weight !== undefined && (
                      <span className="block text-[11px] text-zinc-500">Bobot: {String(weight)}%</span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-sm text-zinc-900">
                    {itemScore}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-end pt-4 border-t border-zinc-100">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
