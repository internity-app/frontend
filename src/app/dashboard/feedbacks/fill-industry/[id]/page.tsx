"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { Send, Loader2, AlertCircle, User as UserIcon, Building2, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fillFeedbackFormSchema, FillFeedbackFormInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { placementService } from "@/services";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { FeedbackQuestion, InternshipPlacement } from "@/types";
import { useCompanyFeedbackDetailFallbackQuery } from "@/hooks/queries/useFeedbackQueries";
import { useCreateCompanyFeedbackResponseMutation } from "@/hooks/mutations/useFeedbackMutations";

export default function FillIndustryFeedbackDetailPage() {
  const router = useRouter();
  const params = useParams();
  const feedbackId = Number(params.id);
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Isi Feedback Industri");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canAccess = hasRole("Pembimbing Industri") || hasPermission("feedbacks:read");

  const { data: activeFeedback, isLoading: isLoadingFeedback } = useCompanyFeedbackDetailFallbackQuery(
    feedbackId,
    !authLoading && canAccess && Boolean(feedbackId)
  );

  const [placementLabel, setPlacementLabel] = useState<string>("");
  const createMutation = useCreateCompanyFeedbackResponseMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FillFeedbackFormInput>({
    resolver: zodResolver(fillFeedbackFormSchema),
    defaultValues: {
      internship_placement_id: "",
      answers: {},
    },
  });

  const selectedPlacementId = watch("internship_placement_id");
  const watchAnswers = watch("answers") || {};

  useEffect(() => {
    if (authLoading || !canAccess || !feedbackId) return;
  }, [authLoading, canAccess, feedbackId]);

  const fetchPlacementsOptions = async (params: { search: string; per_page?: number }) => {
    const res = await placementService.getPlacements({ status: "Active", ...params });
    const list = res.data?.data || res.data || [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name || `Siswa #${p.student_id}`} — ${p.company?.name || "Perusahaan"}`,
      raw: p
    }));
  };

  const handleAnswerChange = (questionId: number, value: string) => {
    setValue("answers", { ...watchAnswers, [questionId]: value });
  };

  const onSubmit = async (data: FillFeedbackFormInput) => {
    if (!activeFeedback) return;

    if (activeFeedback.questions) {
      for (const q of activeFeedback.questions) {
        const val = (data.answers[q.id] ?? "").trim();
        if (q.is_required && !val) {
          toast.error(`Pertanyaan '${q.question || q.question_text}' wajib diisi.`);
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

      router.push("/dashboard/feedbacks/fill-industry");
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
          subtitle="Pilih siswa PKL binaan di industri Anda dan isi pertanyaan evaluasi di bawah ini secara objektif."
          backUrl="/dashboard/feedbacks/fill-industry"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white border border-border rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3 flex items-center gap-2">
              <UserIcon size={16} />
              Pilih Siswa PKL Binaan Perusahaan
            </h2>
            <AsyncSelect
              placeholder="Cari dan pilih siswa magang..."
              value={watch("internship_placement_id")}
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
            {watch("internship_placement_id") && (
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <Badge variant="success">Aktif</Badge>
                <span>{placementLabel.split(" — ")[0]}</span>
                <span>—</span>
                <Building2 size={14} />
                <span>{placementLabel.split(" — ")[1] || "Perusahaan"}</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {(activeFeedback.questions || []).map((q: FeedbackQuestion, idx: number) => (
              <div key={q.id} className="bg-white border border-border rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                  <label className="text-sm font-bold text-navy">
                    {idx + 1}. {q.question || q.question_text}
                    {q.is_required && <span className="text-danger ml-1">*</span>}
                  </label>
                  <Badge variant="warning">
                    {(q.question_type || q.type) === "Options"
                      ? "Pilihan"
                      : (q.question_type || q.type) === "Scale"
                      ? "Skala 1-5"
                      : "Esai"}
                  </Badge>
                </div>

                {(q.question_type || q.type) === "Options" && q.options?.length ? (
                  <Select
                    value={watchAnswers[q.id] ?? ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    options={[
                      { value: "", label: "-- Pilih --" },
                      ...q.options.map((opt: string) => ({ value: opt, label: opt })),
                    ]}
                  />
                ) : (q.question_type || q.type) === "Scale" ? (
                  <Select
                    value={watchAnswers[q.id] ?? ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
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
              onClick={() => router.push("/dashboard/feedbacks/fill-industry")}
              disabled={createMutation.isPending}
            >
              Batal
            </Button>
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
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
