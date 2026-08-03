"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { Send, Loader2, AlertCircle, User as UserIcon, Building2, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fillFeedbackFormSchema, FillFeedbackFormInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { feedbackService, placementService } from "@/services";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Feedback, FeedbackQuestion, InternshipPlacement } from "@/types";

export default function FillIndustryFeedbackDetailPage() {
  const router = useRouter();
  const params = useParams();
  const feedbackId = Number(params.id);
  const { hasPermission, hasRoleType, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Isi Feedback Industri");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canAccess = hasPermission("feedbacks:read") || hasRoleType("company");

  const [activeFeedback, setActiveFeedback] = useState<Feedback | null>(null);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(true);

  const [placements, setPlacements] = useState<InternshipPlacement[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    fetchFeedbackDetail();
    fetchPlacements();
  }, [authLoading, canAccess, feedbackId]);

  const fetchFeedbackDetail = async () => {
    try {
      setIsLoadingFeedback(true);
      let data: Feedback | null = null;
      try {
        const res = await feedbackService.getCompanyFeedbackResponseById(feedbackId);
        data = res.data?.data?.id ? res.data.data : res.data;
      } catch {
        const resFallback = await feedbackService.getSchoolFeedbackById(feedbackId);
        data = resFallback.data?.data?.id ? resFallback.data.data : resFallback.data;
      }

      if (data && data.id) {
        setActiveFeedback(data);
      } else {
        toast.error("Formulir feedback tidak ditemukan.");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr?.response?.data?.message || "Gagal memuat detail feedback.");
    } finally {
      setIsLoadingFeedback(false);
    }
  };

  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const res = await placementService.getPlacements({ status: "Active" });
      const raw = res.data?.data || res.data || [];
      setPlacements(Array.isArray(raw) ? raw : []);
    } catch {
      setPlacements([]);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  const selectedPlacement = useMemo(() => {
    if (!selectedPlacementId) return null;
    return placements.find((p) => p.id === Number(selectedPlacementId)) || null;
  }, [placements, selectedPlacementId]);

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
      setIsSubmitting(true);
      await feedbackService.createCompanyFeedbackResponse({
        school_feedback_id: activeFeedback.id,
        internship_placement_id: Number(data.internship_placement_id),
        answers: Object.entries(data.answers).map(([questionId, answerText]) => ({
          question_id: Number(questionId),
          answer_text: answerText,
        })),
      });

      sessionStorage.setItem("alert_message_success", "Feedback industri berhasil dikirim.");
      router.push("/dashboard/feedbacks/fill-industry");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Gagal mengirim feedback.";
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoadingFeedback) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!activeFeedback) {
    return (
      <div className="text-center py-24 text-zinc-500 text-sm">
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
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3 flex items-center gap-2">
              <UserIcon size={16} />
              Pilih Siswa PKL Binaan Perusahaan
            </h2>
            {isLoadingPlacements ? (
              <div className="flex items-center gap-2 text-sm text-zinc-400 py-2">
                <Loader2 size={16} className="animate-spin" />
                Memuat data siswa...
              </div>
            ) : placements.length === 0 ? (
              <p className="text-sm text-amber-600 flex items-center gap-1">
                <AlertCircle size={14} />
                Tidak ada penempatan siswa aktif.
              </p>
            ) : (
              <Select
                {...register("internship_placement_id")}
                error={errors.internship_placement_id?.message}
                options={[
                  { value: "", label: "-- Pilih Siswa --" },
                  ...placements.map((p) => ({
                    value: String(p.id),
                    label: `${p.student?.full_name || `Siswa #${p.student_id}`} — ${p.company?.name || "Perusahaan"}`,
                  })),
                ]}
              />
            )}
            {selectedPlacement && (
              <div className="flex items-center gap-2 text-sm text-zinc-500">
                <Badge variant="success">{selectedPlacement.status}</Badge>
                <span>{selectedPlacement.student?.full_name}</span>
                <span>—</span>
                <Building2 size={14} />
                <span>{selectedPlacement.company?.name}</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {(activeFeedback.questions || []).map((q: FeedbackQuestion, idx: number) => (
              <div key={q.id} className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3">
                  <label className="text-sm font-bold text-zinc-900">
                    {idx + 1}. {q.question || q.question_text}
                    {q.is_required && <span className="text-rose-500 ml-1">*</span>}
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

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/feedbacks/fill-industry")}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting || !selectedPlacementId}>
              {isSubmitting ? (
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
