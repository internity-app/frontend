"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { Send, Loader2, AlertCircle, User as UserIcon, Building2, FileText } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Feedback, InternshipPlacement } from "@/types";

export default function FillIndustryFeedbackDetailPage() {
  const router = useRouter();
  const params = useParams();
  const feedbackId = Number(params.id);
  const { hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Isi Feedback Industri");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canAccess = hasRole("Pembimbing Perusahaan") || hasRole("Mentor") || hasRole("Admin Perusahaan");

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => setToast({ open: true, title, msg, type });

  const [activeFeedback, setActiveFeedback] = useState<Feedback | null>(null);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(true);

  const [placements, setPlacements] = useState<InternshipPlacement[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(false);
  const [selectedPlacementId, setSelectedPlacementId] = useState("");

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading || !canAccess || !feedbackId) return;
    fetchFeedbackDetail();
    fetchPlacements();
  }, [authLoading, canAccess, feedbackId]);

  const fetchFeedbackDetail = async () => {
    try {
      setIsLoadingFeedback(true);
      let data: any = null;
      try {
        const res = await api.get(`/v1/company/feedback-responses/${feedbackId}`);
        data = res.data?.data?.id ? res.data.data : res.data;
      } catch {
        // Fallback to direct school feedback template endpoint
        const resFallback = await api.get(`/v1/school/feedbacks/${feedbackId}`);
        data = resFallback.data?.data?.id ? resFallback.data.data : resFallback.data;
      }

      if (data && data.id) {
        setActiveFeedback(data);
      } else {
        showToast("Error", "Formulir feedback tidak ditemukan.");
      }
    } catch (err: any) {
      showToast("Gagal", err?.response?.data?.message || "Gagal memuat detail feedback.");
    } finally {
      setIsLoadingFeedback(false);
    }
  };

  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const res = await api.get("/v1/school/placements", { params: { per_page: 1000, status: "Active" } });
      const raw = res.data?.data?.data || res.data?.data || res.data || [];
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
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (errors[questionId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<number, string> = {};
    if (!selectedPlacementId) {
      showToast("Validasi Gagal", "Pilih siswa/penempatan terlebih dahulu.");
      return false;
    }
    if (!activeFeedback || !activeFeedback.questions) return false;
    for (const q of activeFeedback.questions) {
      const val = (answers[q.id] || "").trim();
      if (q.is_required && !val) {
        newErrors[q.id] = "Pertanyaan ini wajib diisi.";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFeedback || !selectedPlacementId) return;
    if (!validate()) return;
    try {
      setIsSubmitting(true);
      await api.post("/v1/company/feedback-responses", {
        school_feedback_id: activeFeedback.id,
        internship_placement_id: Number(selectedPlacementId),
        answers: Object.entries(answers).map(([questionId, answerText]) => ({
          question_id: Number(questionId),
          answer_text: answerText,
        })),
      });
      sessionStorage.setItem("alert_message_success", "Feedback industri berhasil dikirim.");
      router.push("/dashboard/feedbacks/fill-industry");
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal mengirim feedback.";
      showToast("Gagal", errMsg, "error");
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
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({ ...prev, open: false }))} />

      <SubpageHeader
        title={activeFeedback.title}
        subtitle="Pilih siswa PKL binaan di industri Anda dan isi pertanyaan evaluasi di bawah ini secara objektif."
        backUrl="/dashboard/feedbacks/fill-industry"
        icon={FileText}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Placement Selector */}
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
            <p className="text-sm text-amber-600 flex items-center gap-1"><AlertCircle size={14} />Tidak ada penempatan siswa aktif.</p>
          ) : (
            <Select
              value={selectedPlacementId}
              onChange={(e) => setSelectedPlacementId(e.target.value)}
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

        {/* Questions */}
        <div className="space-y-4">
          {(activeFeedback.questions || []).map((q: any, idx: number) => (
            <div key={q.id} className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3">
                <label className="text-sm font-bold text-zinc-900">
                  {idx + 1}. {q.question || q.question_text}
                  {q.is_required && <span className="text-rose-500 ml-1">*</span>}
                </label>
                <Badge variant="warning">
                  {(q.question_type || q.type) === "Options" ? "Pilihan" : (q.question_type || q.type) === "Scale" ? "Skala 1-5" : "Esai"}
                </Badge>
              </div>

              {(q.question_type || q.type) === "Options" && q.options?.length ? (
                <Select
                  value={answers[q.id] || ""}
                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  options={[
                    { value: "", label: "-- Pilih --" },
                    ...q.options.map((opt: string) => ({ value: opt, label: opt })),
                  ]}
                />
              ) : (q.question_type || q.type) === "Scale" ? (
                <Select
                  value={answers[q.id] || ""}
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
                  <textarea
                    value={answers[q.id] || ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder="Tulis jawaban Anda..."
                    rows={3}
                    className={`block w-full rounded-lg border bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white resize-y ${
                      errors[q.id] ? "border-rose-400" : "border-zinc-200"
                    }`}
                  />
                </div>
              )}

              {errors[q.id] && (
                <p className="text-xs text-rose-500 flex items-center gap-1"><AlertCircle size={12} />{errors[q.id]}</p>
              )}
            </div>
          ))}
        </div>

        {/* Submit Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
          <Button type="button" variant="outline" onClick={() => router.push("/dashboard/feedbacks/fill-industry")} disabled={isSubmitting}>Batal</Button>
          <Button type="submit" disabled={isSubmitting || !selectedPlacementId}>
            {isSubmitting ? (
              <><Loader2 size={16} className="animate-spin" /> Mengirim...</>
            ) : (
              <><Send size={16} /> Kirim Feedback</>
            )}
          </Button>
        </div>
      </form>
    </div>
    </PermissionGate>
  );
}
