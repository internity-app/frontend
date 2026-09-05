"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { Send, Loader2, User as UserIcon, Building2, FileText, CheckCircle2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fillFeedbackFormSchema, FillFeedbackFormInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";

import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import Badge from "@/components/ui/Badge";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { FeedbackQuestion, InternshipPlacement } from "@/types";
import { useSchoolFeedbackSupervisorDetailQuery } from "@/hooks/queries/useFeedbackQueries";
import { useCreateSchoolFeedbackResponseMutation } from "@/hooks/mutations/useFeedbackMutations";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";

export default function FillSupervisorFeedbackDetailPage() {
  const router = useRouter();
  const params = useParams();
  const feedbackId = Number(params.id);
  const { hasPermission, isLoading: authLoading } = useAuthStore();




  const canAccess = hasPermission("feedbacks:read");

  const {
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<FillFeedbackFormInput>({
    resolver: zodResolver(fillFeedbackFormSchema),
    defaultValues: {
      internship_placement_id: "",
      answers: {},
    },
  });

  const selectedPlacementId = useWatch({ control, name: "internship_placement_id" });
  const watchAnswers = useWatch({ control, name: "answers" }) || {};

  const { data: activeFeedback, isLoading: isLoadingFeedback } = useSchoolFeedbackSupervisorDetailQuery(
    feedbackId,
    selectedPlacementId ? { internship_placement_id: Number(selectedPlacementId) } : undefined,
    !authLoading && canAccess && Boolean(feedbackId)
  );

  const [placementLabel, setPlacementLabel] = useState<string>("");
  const createMutation = useCreateSchoolFeedbackResponseMutation();

  useEffect(() => {
    if (activeFeedback?.is_submitted && activeFeedback.submitted_response?.answers) {
      const prefilled: Record<number, string> = {};
      activeFeedback.submitted_response.answers.forEach((ans) => {
        prefilled[ans.question_id] = ans.answer_text;
      });
      setValue("answers", prefilled);
    } else {
      setValue("answers", {});
    }
  }, [activeFeedback, setValue]);

  const { data: placementsData } = usePlacementsQuery(
    { status: "Active", per_page: 20 },
    !authLoading && canAccess
  );
  const placementsList = useMemo(() => placementsData?.data || [], [placementsData?.data]);

  const fetchPlacementsOptions = useCallback(
    async (params: { search: string; per_page?: number }) => {
      const q = (params.search || "").toLowerCase().trim();
      const filtered = q
        ? placementsList.filter(
            (p: InternshipPlacement) =>
              (p.student?.full_name || "").toLowerCase().includes(q) ||
              (p.company?.name || "").toLowerCase().includes(q)
          )
        : placementsList;
      return filtered.map((p: InternshipPlacement) => ({
        value: String(p.id),
        label: `${p.student?.full_name || `Siswa #${p.student_id}`} — ${p.company?.name || "Perusahaan"}`,
        raw: p,
      }));
    },
    [placementsList]
  );

  const handleAnswerChange = (questionId: number, value: string) => {
    if (activeFeedback?.is_submitted) return;
    setValue("answers", { ...watchAnswers, [questionId]: value });
  };

  const onSubmit = async (data: FillFeedbackFormInput) => {
    if (!activeFeedback) return;

    if (activeFeedback.questions) {
      for (const q of activeFeedback.questions) {
        const val = (data.answers[q.id] ?? "").trim();
        if (q.is_required && !val) {
          return;
        }
      }
    }

    try {
      await createMutation.mutateAsync({
        school_feedback_id: activeFeedback.id,
        internship_placement_id: Number(data.internship_placement_id),
        answers: Object.entries(data.answers).map(([questionId, answerText]) => ({
          question_id: Number(questionId),
          answer_text: answerText,
        })),
      });

      router.push("/dashboard/general/feedbacks/fill-supervisor");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (authLoading || isLoadingFeedback) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-text-muted" />
      </div>
    );
  }

  if (!activeFeedback) {
    return (
      <div className="text-center py-24 text-text-muted text-sm">
        Formulir feedback tidak ditemukan atau telah dinonaktifkan.
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canAccess}>
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader
          title={activeFeedback.title}
          subtitle="Pilih siswa PKL binaan Anda dan isi pertanyaan evaluasi di bawah ini secara objektif."
          backUrl="/dashboard/general/feedbacks/fill-supervisor"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white border border-border rounded-lg p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3 flex items-center gap-2">
              <UserIcon size={16} />
              Pilih Siswa PKL Binaan
            </h2>
            <AsyncSelect
              placeholder="Cari dan pilih siswa magang..."
              value={selectedPlacementId}
              initialLabel={placementLabel}
              onChange={(val, opt) => {
                setValue("internship_placement_id", val, { shouldValidate: true });
                setPlacementLabel(opt?.label || "");
              }}
              fetchOptions={fetchPlacementsOptions}
            />
            {errors.internship_placement_id && (
              <p className="text-xs text-danger font-medium">{errors.internship_placement_id.message}</p>
            )}
            {selectedPlacementId && (
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <Badge variant="success">Aktif</Badge>
                <span>{placementLabel.split(" — ")[0]}</span>
                <span>—</span>
                <Building2 size={14} />
                <span>{placementLabel.split(" — ")[1] || "Perusahaan"}</span>
              </div>
            )}
          </div>

          {activeFeedback?.is_submitted && (
            <div className="p-4 bg-blue/10 border border-blue/20 rounded-lg flex items-center gap-3 text-blue text-sm font-medium">
              <CheckCircle2 size={18} className="shrink-0 text-blue" />
              <span>Anda telah mengisi dan mengirim feedback ini untuk siswa yang dipilih. Formulir ini dalam mode hanya-baca (tidak dapat diubah kembali).</span>
            </div>
          )}

          <div className="space-y-4">
            {(activeFeedback.questions || []).map((q: FeedbackQuestion, idx: number) => (
              <div key={q.id} className="bg-white border border-border rounded-lg p-5 shadow-xs space-y-4">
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

                {q.question_type === "Options" && q.options?.length ? (
                  <Select
                    value={watchAnswers[q.id] ?? ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    disabled={activeFeedback?.is_submitted}
                    options={[
                      { value: "", label: "-- Pilih --" },
                      ...q.options.map((opt: string) => ({ value: opt, label: opt })),
                    ]}
                  />
                ) : q.question_type === "Scale" ? (
                  <Select
                    value={watchAnswers[q.id] ?? ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    disabled={activeFeedback?.is_submitted}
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
                      value={watchAnswers[q.id] ?? ""}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                      disabled={activeFeedback?.is_submitted}
                      placeholder="Tuliskan masukan dan evaluasi Anda secara rinci..."
                      rows={4}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/general/feedbacks/fill-supervisor")}
              disabled={createMutation.isPending}
            >
              {activeFeedback?.is_submitted ? "Kembali" : "Batal"}
            </Button>
            {!activeFeedback?.is_submitted && (
              <Button type="submit" disabled={createMutation.isPending || !selectedPlacementId}>
                {createMutation.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Mengirim...
                  </>
                ) : (
                  <>
                    <Send size={16} /> Kirim Feedback
                  </>
                )}
              </Button>
            )}
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
