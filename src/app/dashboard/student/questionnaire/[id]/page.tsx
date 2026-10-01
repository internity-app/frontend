"use client";

import React, { use, useState, useEffect } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { useStudentQuestionnaireDetailQuery, useStudentFeedbackDetailQuery } from "@/hooks/queries/student/questionnairesFeedbacksQueries";
import { useSubmitStudentQuestionnaireMutation } from "@/hooks/mutations/student/questionnairesFeedbacksMutations";
import { useSubmitStudentFeedbackResponseMutation } from "@/hooks/mutations/student/questionnairesFeedbacksMutations";
import { useDashboardQuery } from "@/hooks/queries/global/dashboardQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { StudentDashboardData, FeedbackQuestion } from "@/types";
import { Loader2, CheckCircle2, FileText, Save } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fillQuestionnaireSchema, FillQuestionnaireInput } from "@/schemas";

export default function FillQuestionnairePage({ params }: { params: Promise<{ id: string }> }) {
  const { isLoading: authLoading, hasPermission, hasRoleType } = useAuthStore();
  const canRead = (hasPermission("company-questionnaires:read") || hasPermission("feedbacks:read")) && hasRoleType("student");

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

  const submitStudentQuestionnaireMutation = useSubmitStudentQuestionnaireMutation();
  const submitStudentFeedbackResponseMutation = useSubmitStudentFeedbackResponseMutation();
  const isSubmitting = submitStudentQuestionnaireMutation.isPending || submitStudentFeedbackResponseMutation.isPending;

  const [isSuccess, setIsSuccess] = useState(false);

  const {
    handleSubmit,
    setValue,
    reset,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FillQuestionnaireInput>({
    resolver: zodResolver(fillQuestionnaireSchema),
    defaultValues: {
      answers: {},
    },
  });

  const watchedAnswers = useWatch({ control, name: "answers" }) || {};

  useEffect(() => {
    if (evaluationData?.is_submitted && evaluationData.submitted_response?.answers) {
      const prefilled: Record<string, string> = {};
      evaluationData.submitted_response.answers.forEach((ans: { question_id: number | string, answer_text: string }) => {
        prefilled[String(ans.question_id)] = ans.answer_text;
      });
      reset({ answers: prefilled });
    } else {
      reset({ answers: {} });
    }
  }, [evaluationData, reset]);

  const handleAnswerChange = (questionId: number, val: string) => {
    if (evaluationData?.is_submitted) return;
    setValue(`answers.${questionId}`, val, { shouldValidate: true });
    if (val.trim()) {
      clearErrors(`answers.${questionId}` as `answers.${string}`);
    }
  };

  const onSubmit = async (data: FillQuestionnaireInput) => {
    if (!placementId) return;

    const questionsList: (FeedbackQuestion & { is_required?: boolean })[] =
      (evaluationData?.questions as (FeedbackQuestion & { is_required?: boolean })[]) || [];

    let missingRequired = false;
    questionsList.forEach((q) => {
      if (q.id === undefined) return;
      if (q.is_required && !data.answers[String(q.id)]?.trim()) {
        missingRequired = true;
        setError(`answers.${q.id}` as `answers.${string}`, {
          type: "manual",
          message: "Pertanyaan ini wajib dijawab",
        });
      }
    });

    if (missingRequired) return;

    const formattedAnswers = Object.entries(data.answers).map(([qId, text]) => ({
      question_id: Number(qId),
      answer_text: text,
    }));

    try {
      if (evalType === "feedback") {
        await submitStudentFeedbackResponseMutation.mutateAsync({
          school_feedback_id: Number(id),
          internship_placement_id: placementId,
          answers: formattedAnswers,
        });
      } else {
        await submitStudentQuestionnaireMutation.mutateAsync({
          company_questionnaire_id: Number(id),
          internship_placement_id: placementId,
          answers: formattedAnswers,
        });
      }

      setIsSuccess(true);
    } catch {
      // Handled by Axios Interceptor & TanStack Query
    }
  };

  if (isSuccess) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-lg shadow-sm border border-slate-200">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4" />
          <h2 className="text-2xl font-bold text-navy-internity mb-2">Terima Kasih!</h2>
          <p className="text-slate-500 mb-6">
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
            <Loader2 className="w-8 h-8 animate-spin text-teal-internity" />
          </div>
        ) : evaluationData ? (
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              {questionsList.map((q, idx) => {
                const qId = q.id !== undefined ? q.id : idx;
                const fieldError = errors.answers?.[String(qId)]?.message;

                return (
                  <div key={qId} className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                    <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                      <label className="text-sm font-bold text-navy-internity">
                        {idx + 1}. {q.question}
                        {q.is_required && <span className="text-red-600 ml-1">*</span>}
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
                        value={watchedAnswers[String(qId)] ?? ""}
                        onChange={(e) => handleAnswerChange(Number(qId), e.target.value)}
                        disabled={evaluationData?.is_submitted}
                        error={fieldError}
                        options={[
                          { value: "", label: "-- Pilih --" },
                          ...q.options.map((opt: string) => ({ value: opt, label: opt })),
                        ]}
                      />
                    ) : q.question_type === "Scale" ? (
                      <Select
                        value={watchedAnswers[String(qId)] ?? ""}
                        onChange={(e) => handleAnswerChange(Number(qId), e.target.value)}
                        disabled={evaluationData?.is_submitted}
                        error={fieldError}
                        options={[
                          { value: "", label: "-- Pilih Skala 1-5 --" },
                          { value: "1", label: "1 -” Sangat Kurang" },
                          { value: "2", label: "2 -” Kurang" },
                          { value: "3", label: "3 -” Cukup" },
                          { value: "4", label: "4 -” Baik" },
                          { value: "5", label: "5 -” Sangat Baik" },
                        ]}
                      />
                    ) : (
                      <div className="w-full">
                        <Textarea
                          value={watchedAnswers[String(qId)] ?? ""}
                          onChange={(e) => handleAnswerChange(Number(qId), e.target.value)}
                          disabled={evaluationData?.is_submitted}
                          placeholder="Tuliskan masukan dan evaluasi Anda secara rinci..."
                          rows={4}
                          error={fieldError}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 mt-8">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/student/questionnaire")}
                disabled={isSubmitting}
              >
                {evaluationData?.is_submitted ? "Kembali" : "Batal"}
              </Button>
              {!evaluationData?.is_submitted && (
                <Button variant="teal-internity" type="submit" disabled={isSubmitting || !questionsList.length} className="min-w-30" isLoading={isSubmitting}>
                  <Save size={14} /> Kirim Jawaban
                </Button>
              )}
            </div>
          </form>
        ) : (
          <div className="text-center py-20 text-slate-500">Data evaluasi tidak ditemukan.</div>
        )}
      </div>
    </PermissionGate>
  );
}


