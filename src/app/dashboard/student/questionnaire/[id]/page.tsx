"use client";

import React, { use, useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import SubpageHeader from "@/components/ui/SubpageHeader";
import {
  useStudentQuestionnaireDetailQuery,
  useStudentFeedbackDetailQuery,
} from "@/hooks/queries/useStudentQuestionnaireQueries";
import { questionnaireService } from "@/services/questionnaireService";
import { feedbackService } from "@/services/feedbackService";
import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { StudentDashboardData, FeedbackQuestion } from "@/types";
import { Loader2, CheckCircle2, FileText } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

export default function FillQuestionnairePage({ params }: { params: Promise<{ id: string }> }) {
  const { isLoading: authLoading, hasPermission, hasRoleType } = useAuthStore();
  const canRead = (hasPermission("questionnaires:read") || hasPermission("feedbacks:read")) && hasRoleType("student");

  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const evalType = searchParams.get("type") === "feedback" ? "feedback" : "questionnaire";

  const { data: dashboardData } = useDashboardQuery(!authLoading);
  const placementId = (dashboardData as StudentDashboardData)?.placement?.id;

  const { data: questionnaireData, isLoading: isLoadingQ } = useStudentQuestionnaireDetailQuery(
    id,
    undefined,
    evalType === "questionnaire"
  );
  const { data: feedbackData, isLoading: isLoadingF } = useStudentFeedbackDetailQuery(
    id,
    undefined,
    evalType === "feedback"
  );

  const evaluationData = evalType === "feedback" ? feedbackData : questionnaireData;
  const isLoading = evalType === "feedback" ? isLoadingF : isLoadingQ;

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  React.useEffect(() => {
    if (evaluationData?.is_submitted && evaluationData.submitted_response?.answers) {
      const prefilled: Record<number, string> = {};
      evaluationData.submitted_response.answers.forEach((ans) => {
        prefilled[ans.question_id] = ans.answer_text;
      });
      const timer = setTimeout(() => {
        setAnswers(prefilled);
      }, 0);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => {
        setAnswers({});
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [evaluationData]);

  const handleAnswerChange = (questionId: number, val: string) => {
    if (evaluationData?.is_submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementId) return;

    const questionsList: (FeedbackQuestion & { is_required?: boolean })[] =
      (evaluationData?.questions as (FeedbackQuestion & { is_required?: boolean })[]) || [];

    let missingRequired = false;
    questionsList.forEach((q) => {
      if (q.id === undefined) return;
      if (q.is_required && !answers[q.id]) {
        missingRequired = true;
      }
    });

    if (missingRequired) return;

    setIsSubmitting(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([qId, text]) => ({
        question_id: Number(qId),
        answer_text: text,
      }));

      if (evalType === "feedback") {
        await feedbackService.submitStudentFeedbackResponse({
          school_feedback_id: Number(id),
          internship_placement_id: placementId,
          answers: formattedAnswers,
        });
      } else {
        await questionnaireService.submitStudentQuestionnaire({
          company_questionnaire_id: Number(id),
          internship_placement_id: placementId,
          answers: formattedAnswers,
        });
      }

      setIsSuccess(true);
    } catch {
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl shadow-sm border border-border">
          <CheckCircle2 className="w-16 h-16 text-success mb-4" />
          <h2 className="text-2xl font-bold text-navy mb-2">Terima Kasih!</h2>
          <p className="text-text-muted mb-6">
            Jawaban {evalType === "feedback" ? "feedback sekolah" : "kuesioner"} Anda telah berhasil direkam.
          </p>
          <Button onClick={() => router.push("/dashboard/student/questionnaire")}>
            Kembali ke Daftar Evaluasi
          </Button>
        </div>
      </PermissionGate>
    );
  }

  const questionsList: (FeedbackQuestion & { is_required?: boolean })[] =
    (evaluationData?.questions as (FeedbackQuestion & { is_required?: boolean })[]) || [];

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader
          title={evaluationData?.title || (evalType === "feedback" ? "Isi Feedback Sekolah" : "Isi Kuesioner")}
          subtitle="Jawab pertanyaan-pertanyaan berikut dengan jujur dan seksama."
          backUrl="/dashboard/student/questionnaire"
          icon={FileText}
        />

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : evaluationData ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              {questionsList.map((q, idx) => (
                <div key={q.id || idx} className="bg-white border border-border rounded-xl p-5 shadow-xs space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                    <label className="text-sm font-bold text-navy">
                      {idx + 1}. {q.question}
                      {q.is_required && <span className="text-danger ml-1">*</span>}
                    </label>
                    <Badge variant="warning">
                      {q.question_type === "Options"
                        ? "Pilihan"
                        : q.question_type === "Scale"
                        ? "Skala 1-5"
                        : "Esai"}
                    </Badge>
                  </div>

                  {q.question_type === "Options" && q.options ? (
                    <Select
                      value={answers[q.id!] ?? ""}
                      onChange={(e) => handleAnswerChange(q.id as number, e.target.value)}
                      disabled={evaluationData?.is_submitted}
                      options={[
                        { value: "", label: "-- Pilih --" },
                        ...q.options.map((opt: string) => ({ value: opt, label: opt })),
                      ]}
                    />
                  ) : q.question_type === "Scale" ? (
                    <Select
                      value={answers[q.id!] ?? ""}
                      onChange={(e) => handleAnswerChange(q.id as number, e.target.value)}
                      disabled={evaluationData?.is_submitted}
                      options={[
                        { value: "", label: "-- Pilih Skala 1-5 --" },
                        { value: "1", label: "1 — Sangat Kurang" },
                        { value: "2", label: "2 — Kurang" },
                        { value: "3", label: "3 — Cukup" },
                        { value: "4", label: "4 — Baik" },
                        { value: "5", label: "5 — Sangat Baik" },
                      ]}
                    />
                  ) : (
                    <div className="w-full">
                      <Textarea
                        value={answers[q.id!] ?? ""}
                        onChange={(e) => handleAnswerChange(q.id as number, e.target.value)}
                        disabled={evaluationData?.is_submitted}
                        placeholder="Tuliskan masukan dan evaluasi Anda secara rinci..."
                        rows={4}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-8">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/student/questionnaire")}
                disabled={isSubmitting}
              >
                {evaluationData?.is_submitted ? "Kembali" : "Batal"}
              </Button>
              {!evaluationData?.is_submitted && (
                <Button type="submit" disabled={isSubmitting || !questionsList.length} className="min-w-30" isLoading={isSubmitting}>
                  Kirim Jawaban
                </Button>
              )}
            </div>
          </form>
        ) : (
          <div className="text-center py-20 text-text-muted">Data evaluasi tidak ditemukan.</div>
        )}
      </div>
    </PermissionGate>
  );
}