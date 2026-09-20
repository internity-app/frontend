"use client";

import React from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAdminSchoolFeedbackResponseDetailQuery } from '@/hooks/queries/school/feedbacksQueries';
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { FileText, User, Users, Loader2, ArrowLeft } from "lucide-react";

export default function FeedbackResponseDetailPage() {
  const { isLoading: authLoading, hasPermission } = useAuthStore();
  const router = useRouter();
  
  const params = useParams();
  const responseId = Number(params.responseId);

  const canRead = hasPermission("feedbacks:read");

  const { data: responseData, isLoading } = useAdminSchoolFeedbackResponseDetailQuery(
    responseId,
    !authLoading && canRead
  );

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-slate-500" />
      </div>
    );
  }

  if (!responseData) {
    return (
      <div className="text-center py-24 text-slate-500 text-sm">
        Respon feedback tidak ditemukan atau Anda tidak memiliki akses.
      </div>
    );
  }

  const getTargetRoleLabel = (role: string) => {
    switch (role) {
      case "Student": return "Siswa PKL";
      case "Parent": return "Orang Tua / Wali";
      case "SchoolSupervisor": return "Pembimbing Sekolah";
      case "CompanySupervisor": return "Pembimbing Industri";
      default: return role || "Responden";
    }
  };

  const responder = responseData.responder;
  const placement = responseData.placement;
  const feedback = responseData.school_feedback;
  const targetRole = feedback?.target_role || "";
  const answers = responseData.answers || [];

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader
          title="Review Jawaban Feedback"
          subtitle={`Melihat detail tanggapan dari ${responder?.full_name || "Responden"} untuk ${feedback?.title || "Feedback"}`}
          backUrl={`/dashboard/general/feedbacks/${feedback?.id}`}
          icon={FileText}
        />

        {/* Responder & Context Details */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
              <User size={16} className="text-teal-internity" />
              Detail Pengisi (Responder)
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                <span className="text-slate-500">Nama Responder:</span>
                <span className="font-semibold text-navy-internity">{responder?.full_name || "-"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                <span className="text-slate-500">Peran Target:</span>
                <Badge variant="neutral">{getTargetRoleLabel(targetRole)}</Badge>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                <span className="text-slate-500">Tanggal Mengisi:</span>
                <span className="font-mono text-slate-500">
                  {responseData.submitted_at
                    ? new Date(responseData.submitted_at).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "-"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
              <Users size={16} className="text-teal-internity" />
              Siswa Terkait
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                <span className="text-slate-500">Nama Siswa:</span>
                <span className="font-semibold text-navy-internity">{placement?.student?.full_name || "-"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                <span className="text-slate-500">Kelas & Jurusan:</span>
                <span className="font-medium text-navy-internity">
                  {placement?.student?.class
                    ? `${placement.student.class.name} (${placement.student.class.major?.code || "-"})`
                    : "-"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Answers List */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-navy-internity uppercase tracking-wider pl-1">
            Jawaban Pertanyaan ({answers.length})
          </h2>

          <div className="space-y-4">
            {answers.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-slate-500 italic">
                Tidak ada jawaban yang terekam.
              </div>
            ) : (
              answers.map((ans, idx) => {
                const questionText = ans.question_text || `Pertanyaan #${ans.question_id}`;
                const answerText = ans.answer_text || "-";

                return (
                  <div key={ans.id || idx} className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-3">
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="text-sm font-bold text-navy-internity leading-relaxed">
                        {idx + 1}. {questionText}
                      </h4>
                    </div>
                    
                    <div className="bg-slate-50/40 border border-slate-200/60 rounded-lg p-4 text-sm text-navy-internity font-semibold whitespace-pre-wrap">
                      {answerText}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Back Actions */}
        <div className="flex justify-end pt-4 border-t border-slate-200">
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={() => router.push(`/dashboard/general/feedbacks/${feedback?.id}`)}
          >
            <ArrowLeft size={16} />
            Kembali ke Detail Feedback
          </Button>
        </div>
      </div>
    </PermissionGate>
  );
}
