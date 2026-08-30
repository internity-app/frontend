"use client";

import React, { use, useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import { useStudentFeedbackDetailQuery } from "@/hooks/queries/useStudentQuestionnaireQueries";
import { feedbackService } from "@/services/feedbackService";
import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { GuardianDashboardData, FeedbackQuestion } from "@/types";
import { Loader2, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function FillGuardianFeedbackDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { isLoading: authLoading, hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("feedbacks:read") && hasRoleType("guardian");

  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const { data: dashboardData, isLoading: isLoadingDashboard } = useDashboardQuery(!authLoading && canRead);
  const guardianData = dashboardData as GuardianDashboardData | null;
  const studentsWithPlacements = guardianData?.students?.filter(s => s.placement) || [];

  const { data: feedbackData, isLoading: isLoadingFeedback } = useStudentFeedbackDetailQuery(
    id,
    !authLoading && canRead
  );

  const [selectedPlacementId, setSelectedPlacementId] = useState<string>("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const placementIdToUse = selectedPlacementId || (studentsWithPlacements[0]?.placement?.id ? String(studentsWithPlacements[0].placement.id) : "");

  const handleAnswerChange = (questionId: number, val: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementIdToUse) return;

    const questionsList: (FeedbackQuestion & { is_required?: boolean })[] =
      (feedbackData?.questions as (FeedbackQuestion & { is_required?: boolean })[]) || [];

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

      await feedbackService.submitStudentFeedbackResponse({
        school_feedback_id: Number(id),
        internship_placement_id: Number(placementIdToUse),
        answers: formattedAnswers,
      });

      setIsSuccess(true);
    } catch {
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isLoadingDashboard || isLoadingFeedback;

  if (isLoading || authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-center space-y-4">
        <div className="rounded-full bg-success/15 p-4 text-success">
          <CheckCircle2 className="h-12 w-12" />
        </div>
        <h2 className="text-xl font-bold text-navy">Feedback Berhasil Dikirim</h2>
        <p className="text-sm text-text-muted max-w-md">
          Terima kasih atas partisipasi Anda dalam mengisi survei kepuasan program PKL ini.
        </p>
        <Button onClick={() => router.push("/dashboard/guardian/feedback")}>
          Kembali ke Daftar
        </Button>
      </div>
    );
  }

  const questions: (FeedbackQuestion & { is_required?: boolean })[] = feedbackData?.questions || [];

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/guardian/feedback")}
          >
            <ArrowLeft size={16} className="mr-1.5" />
            Kembali
          </Button>
        </div>

        <PageHeader
          title={feedbackData?.title || "Isi Feedback Sekolah"}
          subtitle="Silakan isi pertanyaan survei di bawah ini dengan lengkap dan jujur."
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          {studentsWithPlacements.length > 1 && (
            <div className="bg-white border border-border rounded-xl p-5 shadow-xs space-y-2">
              <label className="block text-sm font-semibold text-navy">
                Pilih Anak <span className="text-danger">*</span>
              </label>
              <Select
                value={placementIdToUse}
                onChange={(e) => setSelectedPlacementId(e.target.value)}
                options={studentsWithPlacements.map(s => ({
                  value: String(s.placement?.id),
                  label: `${s.student_name} (${s.placement?.company_name})`,
                }))}
              />
            </div>
          )}

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const isRequired = q.is_required !== false;
              return (
                <div key={q.id} className="bg-white border border-border rounded-xl p-5 shadow-xs space-y-3">
                  <div className="flex gap-2">
                    <span className="font-mono text-sm font-semibold text-primary">{idx + 1}.</span>
                    <div>
                      <h4 className="text-sm font-bold text-navy leading-normal">
                        {q.question} {isRequired && <span className="text-danger">*</span>}
                      </h4>
                    </div>
                  </div>

                  {q.question_type === "Scale" ? (
                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <label
                          key={val}
                          className={`flex items-center gap-2 border border-border rounded-lg px-4 py-2 text-sm font-medium cursor-pointer transition ${
                            answers[q.id!] === String(val)
                              ? "border-primary bg-primary/5 text-primary"
                              : "hover:bg-bg"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            value={val}
                            checked={answers[q.id!] === String(val)}
                            onChange={() => handleAnswerChange(q.id!, String(val))}
                            className="text-primary focus:ring-primary h-4 w-4"
                          />
                          <span>{val}</span>
                        </label>
                      ))}
                    </div>
                  ) : q.question_type === "Options" ? (
                    <div className="space-y-2 pt-2">
                      {(q.options as string[] || []).map((opt) => (
                        <label
                          key={opt}
                          className={`flex items-center gap-2 border border-border rounded-lg px-4 py-2.5 text-sm font-medium cursor-pointer transition ${
                            answers[q.id!] === opt
                              ? "border-primary bg-primary/5 text-primary"
                              : "hover:bg-bg"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            value={opt}
                            checked={answers[q.id!] === opt}
                            onChange={() => handleAnswerChange(q.id!, opt)}
                            className="text-primary focus:ring-primary h-4 w-4"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="pt-2">
                      <Textarea
                        placeholder="Ketik jawaban Anda di sini..."
                        value={answers[q.id!] || ""}
                        onChange={(e) => handleAnswerChange(q.id!, e.target.value)}
                        required={isRequired}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={isSubmitting || !placementIdToUse}
              isLoading={isSubmitting}
            >
              Kirim Feedback
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
