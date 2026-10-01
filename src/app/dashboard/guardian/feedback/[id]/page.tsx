"use client";

import React, { use, useState, useEffect } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { useStudentFeedbackDetailQuery } from "@/hooks/queries/student/questionnairesFeedbacksQueries";
import { useSubmitStudentFeedbackResponseMutation } from "@/hooks/mutations/student/questionnairesFeedbacksMutations";
import { useDashboardQuery } from "@/hooks/queries/global/dashboardQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { GuardianDashboardData, FeedbackQuestion } from "@/types";
import { Loader2, CheckCircle2, FileText, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fillFeedbackFormSchema, FillFeedbackFormInput } from "@/schemas";

export default function FillGuardianFeedbackDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { isLoading: authLoading, hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("feedbacks:read") && hasRoleType("guardian");

  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const { data: dashboardData, isLoading: isLoadingDashboard } = useDashboardQuery(!authLoading && canRead);
  const guardianData = dashboardData as GuardianDashboardData | null;
  const studentsWithPlacements = guardianData?.students?.filter(s => s.placement) || [];

  const defaultPlacementId = studentsWithPlacements[0]?.placement?.id ? Number(studentsWithPlacements[0].placement.id) : 0;

  const submitFeedbackMutation = useSubmitStudentFeedbackResponseMutation();
  const isSubmitting = submitFeedbackMutation.isPending;
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    handleSubmit,
    setValue,
    reset,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FillFeedbackFormInput>({
    resolver: zodResolver(fillFeedbackFormSchema),
    defaultValues: {
      internship_placement_id: defaultPlacementId,
      answers: {},
    },
  });

  const watchedPlacementId = useWatch({ control, name: "internship_placement_id" }) || defaultPlacementId;
  const watchedAnswers = useWatch({ control, name: "answers" }) || {};

  useEffect(() => {
    if (defaultPlacementId && !watchedPlacementId) {
      setValue("internship_placement_id", defaultPlacementId, { shouldValidate: true });
    }
  }, [defaultPlacementId, watchedPlacementId, setValue]);

  const { data: feedbackData, isLoading: isLoadingFeedback } = useStudentFeedbackDetailQuery(
    id,
    watchedPlacementId ? { internship_placement_id: Number(watchedPlacementId) } : undefined,
    !authLoading && canRead && Boolean(watchedPlacementId)
  );

  useEffect(() => {
    if (feedbackData?.is_submitted && feedbackData.submitted_response?.answers) {
      const prefilled: Record<string, string> = {};
      feedbackData.submitted_response.answers.forEach((ans: { question_id: number | string; answer_text: string }) => {
        prefilled[String(ans.question_id)] = ans.answer_text;
      });
      reset({
        internship_placement_id: watchedPlacementId,
        answers: prefilled,
      });
    } else {
      reset({
        internship_placement_id: watchedPlacementId,
        answers: {},
      });
    }
  }, [feedbackData, watchedPlacementId, reset]);

  const handleAnswerChange = (questionId: number, val: string) => {
    if (feedbackData?.is_submitted) return;
    setValue(`answers.${questionId}`, val, { shouldValidate: true });
    if (val.trim()) {
      clearErrors(`answers.${questionId}` as `answers.${string}`);
    }
  };

  const onSubmit = async (data: FillFeedbackFormInput) => {
    if (!data.internship_placement_id) return;

    const questionsList: (FeedbackQuestion & { is_required?: boolean })[] =
      (feedbackData?.questions as (FeedbackQuestion & { is_required?: boolean })[]) || [];

    let missingRequired = false;
    questionsList.forEach((q) => {
      if (q.id === undefined) return;
      const isRequired = q.is_required !== false;
      if (isRequired && !data.answers[String(q.id)]?.trim()) {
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
      await submitFeedbackMutation.mutateAsync({
        school_feedback_id: Number(id),
        internship_placement_id: Number(data.internship_placement_id),
        answers: formattedAnswers,
      });
      setIsSuccess(true);
    } catch {
      // Handled by Axios Interceptor & TanStack Query
    }
  };

  const isLoading = isLoadingDashboard || isLoadingFeedback;

  if (isLoading || authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-internity" />
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-center space-y-4">
        <div className="rounded-full bg-emerald-500/15 p-4 text-emerald-500">
          <CheckCircle2 className="h-12 w-12" />
        </div>
        <h2 className="text-xl font-bold text-navy-internity">Feedback Berhasil Dikirim</h2>
        <p className="text-sm text-slate-500 max-w-md">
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

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {studentsWithPlacements.length > 1 && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-2">
              <label className="block text-sm font-semibold text-navy-internity">
                Pilih Anak <span className="text-red-600">*</span>
              </label>
              <Select
                value={watchedPlacementId ? String(watchedPlacementId) : ""}
                onChange={(e) => setValue("internship_placement_id", Number(e.target.value) || 0, { shouldValidate: true })}
                error={errors.internship_placement_id?.message}
                options={studentsWithPlacements.map(s => ({
                  value: String(s.placement?.id),
                  label: s.student_name,
                }))}
              />
            </div>
          )}

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const qId = q.id !== undefined ? q.id : idx;
              const isRequired = q.is_required !== false;
              const fieldError = errors.answers?.[String(qId)]?.message;

              return (
                <div key={qId} className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                    <label className="text-sm font-bold text-navy-internity">
                      {idx + 1}. {q.question}
                      {isRequired && <span className="text-red-600 ml-1">*</span>}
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
                      value={watchedAnswers[String(qId)] ?? ""}
                      onChange={(e) => handleAnswerChange(Number(qId), e.target.value)}
                      disabled={feedbackData?.is_submitted}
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
                      disabled={feedbackData?.is_submitted}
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
                        disabled={feedbackData?.is_submitted}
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

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/guardian/feedback")}
              disabled={isSubmitting}
            >
              {feedbackData?.is_submitted ? "Kembali" : "Batal"}
            </Button>
            {!feedbackData?.is_submitted && (
              <Button type="submit" variant="teal-internity" disabled={isSubmitting || !watchedPlacementId} isLoading={isSubmitting}>
                <Save size={14} />
                Kirim Feedback
              </Button>
            )}
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}

