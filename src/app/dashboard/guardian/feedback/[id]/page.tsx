"use client";

import React, { use, useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { useStudentFeedbackDetailQuery } from "@/hooks/queries/useStudentQuestionnaireQueries";
import { feedbackService } from "@/services/feedbackService";
import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { GuardianDashboardData, FeedbackQuestion } from "@/types";
import { Loader2, CheckCircle2, FileText } from "lucide-react";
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

  const [selectedPlacementId, setSelectedPlacementId] = useState<string>("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const placementIdToUse = selectedPlacementId || (studentsWithPlacements[0]?.placement?.id ? String(studentsWithPlacements[0].placement.id) : "");

  const { data: feedbackData, isLoading: isLoadingFeedback } = useStudentFeedbackDetailQuery(
    id,
    placementIdToUse ? { internship_placement_id: Number(placementIdToUse) } : undefined,
    !authLoading && canRead && Boolean(placementIdToUse)
  );

  React.useEffect(() => {
    if (feedbackData?.is_submitted && feedbackData.submitted_response?.answers) {
      const prefilled: Record<number, string> = {};
      feedbackData.submitted_response.answers.forEach((ans) => {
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
  }, [feedbackData]);

  const handleAnswerChange = (questionId: number, val: string) => {
    if (feedbackData?.is_submitted) return;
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
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader
          title={feedbackData?.title || "Isi Feedback Sekolah"}
          subtitle="Silakan isi pertanyaan survei di bawah ini dengan lengkap dan jujur."
          backUrl="/dashboard/guardian/feedback"
          icon={FileText}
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
                  label: s.student_name,
                }))}
              />
            </div>
          )}

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const isRequired = q.is_required !== false;
              return (
                <div key={q.id} className="bg-white border border-border rounded-xl p-5 shadow-xs space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                    <label className="text-sm font-bold text-navy">
                      {idx + 1}. {q.question}
                      {isRequired && <span className="text-danger ml-1">*</span>}
                    </label>
                    <Badge variant="warning">
                      {q.question_type === "Options"
                        ? "Pilihan"
                        : q.question_type === "Scale"
                        ? "Skala 1-5"
                        : "Esai"}
                    </Badge>
                  </div>

                  {q.question_type === "Options" && q.options?.length ? (
                    <Select
                      value={answers[q.id!] ?? ""}
                      onChange={(e) => handleAnswerChange(q.id!, e.target.value)}
                      disabled={feedbackData?.is_submitted}
                      options={[
                        { value: "", label: "-- Pilih --" },
                        ...q.options.map((opt: string) => ({ value: opt, label: opt })),
                      ]}
                    />
                  ) : q.question_type === "Scale" ? (
                    <Select
                      value={answers[q.id!] ?? ""}
                      onChange={(e) => handleAnswerChange(q.id!, e.target.value)}
                      disabled={feedbackData?.is_submitted}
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
                        onChange={(e) => handleAnswerChange(q.id!, e.target.value)}
                        disabled={feedbackData?.is_submitted}
                        placeholder="Tuliskan masukan dan evaluasi Anda secara rinci..."
                        rows={4}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/guardian/feedback")}
              disabled={isSubmitting}
            >
              {feedbackData?.is_submitted ? "Kembali" : "Batal"}
            </Button>
            {!feedbackData?.is_submitted && (
              <Button type="submit" disabled={isSubmitting || !placementIdToUse} isLoading={isSubmitting}>
                Kirim Feedback
              </Button>
            )}
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
