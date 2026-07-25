"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useAlertModal } from "@/hooks/useAlertModal";

import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import MissingRelationAlert from "@/components/ui/MissingRelationAlert";
import SubpageHeader from "@/components/ui/SubpageHeader";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import Badge from "@/components/ui/Badge";

import { 
  ClipboardList, 
  HelpCircle, 
  Loader2, 
  Star, 
  CheckCircle2, 
  User,
  Building2,
  Calendar
} from "lucide-react";

interface Question {
  id: number;
  question: string;
  question_type: "Essay" | "Scale" | "Options";
  options: string[] | string | null;
  is_required: boolean;
}

interface Feedback {
  id: number;
  title: string;
  target_role: string;
  questions: Question[];
}

interface Placement {
  id: number;
  student?: {
    full_name: string;
    student_number: string;
  };
}

export default function FillFeedbackPage() {
  const { user, isLoading: authLoading, hasRoleType } = useAuth();
  const router = useRouter();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => setToast({ open: true, title, msg, type });

  const isCompanyUser = useMemo(() => hasRoleType("company"), [hasRoleType]);
  const isSchoolSupervisor = useMemo(() => hasRoleType("school"), [hasRoleType]);

  const companyId = user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;
  const supervisorId = user?.profile?.id || (user as any)?.schoolSupervisor?.id;

  useEffect(() => {
    if (!authLoading && !isCompanyUser && !isSchoolSupervisor) {
      router.push("/dashboard");
    }
  }, [authLoading, isCompanyUser, isSchoolSupervisor, router]);

  // Manual Fetching States
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string>("");
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string>("");
  
  const [answers, setAnswers] = useState<Record<number, string>>({});
  
  const [isLoadingFeedbacks, setIsLoadingFeedbacks] = useState(false);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch active feedbacks based on role type
  const fetchFeedbacks = useCallback(async () => {
    setIsLoadingFeedbacks(true);
    try {
      const endpoint = isCompanyUser 
        ? "/v1/company/feedback-responses" 
        : "/v1/school/feedback-responses";
      const res = await api.get(endpoint);
      setFeedbacks(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Gagal memuat feedback:", err);
    } finally {
      setIsLoadingFeedbacks(false);
    }
  }, [isCompanyUser]);

  // Fetch placements based on role type
  const fetchPlacements = useCallback(async () => {
    setIsLoadingPlacements(true);
    try {
      if (isCompanyUser) {
        // Fetch allocations for company
        const res = await api.get("/v1/company/allocations", { params: { per_page: 100 } });
        setPlacements(res.data?.data || res.data || []);
      } else if (isSchoolSupervisor) {
        // Fetch placements for school supervisor
        const res = await api.get("/v1/school/placements", { 
          params: { per_page: 100, school_supervisor_id: supervisorId } 
        });
        setPlacements(res.data?.data || res.data || []);
      }
    } catch (err) {
      console.error("Gagal memuat penempatan:", err);
    } finally {
      setIsLoadingPlacements(false);
    }
  }, [isCompanyUser, isSchoolSupervisor, supervisorId]);

  useEffect(() => {
    if (authLoading) return;
    if (isCompanyUser || isSchoolSupervisor) {
      fetchFeedbacks();
      fetchPlacements();
    }
  }, [authLoading, isCompanyUser, isSchoolSupervisor, fetchFeedbacks, fetchPlacements]);

  const placementOptions = useMemo(() => {
    return [
      { value: "", label: "-- Pilih Siswa Magang --" },
      ...placements.map(p => ({
        value: String(p.id),
        label: `${p.student?.full_name || "-"} (${p.student?.student_number || "-"})`
      }))
    ];
  }, [placements]);

  const feedbackOptions = useMemo(() => {
    return [
      { value: "", label: "-- Pilih Formulir Feedback --" },
      ...feedbacks.map(f => ({
        value: String(f.id),
        label: f.title
      }))
    ];
  }, [feedbacks]);

  // Handle selected feedback questions initialization
  const selectedFeedback = useMemo(() => {
    return feedbacks.find(f => Number(f.id) === Number(selectedFeedbackId));
  }, [feedbacks, selectedFeedbackId]);

  useEffect(() => {
    if (selectedFeedback) {
      const initialAnswers: Record<number, string> = {};
      selectedFeedback.questions?.forEach(q => {
        initialAnswers[q.id] = "";
      });
      setAnswers(initialAnswers);
    } else {
      setAnswers({});
    }
  }, [selectedFeedback]);

  // Parse options helper
  const parseOptions = (options: any): string[] => {
    if (!options) return [];
    if (Array.isArray(options)) return options;
    if (typeof options === "string") {
      try {
        if (options.startsWith("[")) {
          return JSON.parse(options);
        }
      } catch {
        // Fallback
      }
      return options.split(",").map(o => o.trim());
    }
    return [];
  };

  const handleAnswerChange = (questionId: number, value: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacementId) {
      showToast("Peringatan", "Silakan pilih siswa terlebih dahulu.", "info");
      return;
    }
    if (!selectedFeedbackId) {
      showToast("Peringatan", "Silakan pilih formulir feedback terlebih dahulu.", "info");
      return;
    }

    // Validate required fields
    if (selectedFeedback) {
      for (const q of selectedFeedback.questions) {
        if (q.is_required && !answers[q.id]?.trim()) {
          showToast("Jawaban Belum Lengkap", `Pertanyaan "${q.question}" wajib diisi.`, "error");
          return;
        }
      }
    }

    try {
      setIsSubmitting(true);
      const payload = {
        internship_placement_id: Number(selectedPlacementId),
        school_feedback_id: Number(selectedFeedbackId),
        answers: Object.entries(answers).map(([qId, val]) => ({
          question_id: Number(qId),
          answer_text: String(val).trim()
        }))
      };

      const endpoint = isCompanyUser 
        ? "/v1/company/feedback-responses" 
        : "/v1/school/feedback-responses";

      await api.post(endpoint, payload);

      showAlert({
        title: "Feedback Berhasil Dikirim",
        message: "Evaluasi/feedback Anda telah berhasil disimpan dan diserahkan ke sistem sekolah.",
        variant: "success",
        onConfirm: () => {
          setSelectedFeedbackId("");
          setSelectedPlacementId("");
          setAnswers({});
          closeAlert();
        }
      });
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal mengirim feedback.";
      showToast("Pengiriman Gagal", errMsg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-100 items-center justify-center p-8 text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>Memuat data autentikasi...</span>
      </div>
    );
  }

  // Relations Guards
  if (isCompanyUser && !companyId) return <MissingRelationAlert type="company" />;
  if (isSchoolSupervisor && !supervisorId) return <MissingRelationAlert type="supervisor" />;

  if (!isCompanyUser && !isSchoolSupervisor) {
    return (
      <div className="flex min-h-100 flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-zinc-200">
        <HelpCircle size={48} className="text-zinc-400 mb-3" />
        <h3 className="text-lg font-bold text-zinc-900">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 max-w-sm mt-1">
          Halaman ini khusus untuk Pembimbing Perusahaan dan Pembimbing Sekolah.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <SubpageHeader
        title="Isi Feedback Evaluasi Sekolah"
        subtitle="Kirimkan penilaian, saran, dan umpan balik atas kinerja siswa magang binaan Anda. Masukan Anda sangat berarti bagi pengembangan kurikulum sekolah."
        backUrl="/dashboard"
        icon={ClipboardList}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Selection Card */}
        <div className="lg:col-span-1 bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-5">
          <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2">
            <User size={18} className="text-primary" /> Parameter Penilaian
          </h3>

          <div className="space-y-4">
            <Select
              label="Pilih Siswa / Mahasiswa"
              value={selectedPlacementId}
              onChange={(e) => setSelectedPlacementId(e.target.value)}
              disabled={isLoadingPlacements}
              required
              options={placementOptions}
            />

            <Select
              label="Pilih Formulir Feedback"
              value={selectedFeedbackId}
              onChange={(e) => setSelectedFeedbackId(e.target.value)}
              disabled={isLoadingFeedbacks}
              required
              options={feedbackOptions}
            />
          </div>

          {!selectedPlacementId || !selectedFeedbackId ? (
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-center">
              <p className="text-xs text-zinc-500 leading-relaxed">
                Silakan pilih siswa dan formulir feedback untuk menampilkan butir pertanyaan evaluasi.
              </p>
            </div>
          ) : null}
        </div>

        {/* Dynamic Form Area */}
        <div className="lg:col-span-2">
          {selectedFeedback && selectedPlacementId ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs space-y-6">
                <div className="border-b border-zinc-100 pb-4">
                  <h2 className="text-lg font-bold text-zinc-950">
                    {selectedFeedback.title}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">
                    Silakan isi semua kolom di bawah ini secara jujur dan objektif. Tanda (<span className="text-red-500">*</span>) menunjukkan kolom wajib diisi.
                  </p>
                </div>

                <div className="space-y-6">
                  {selectedFeedback.questions && selectedFeedback.questions.length > 0 ? (
                    selectedFeedback.questions.map((q, idx) => {
                      const qOpts = parseOptions(q.options);
                      return (
                        <div key={q.id} className="space-y-2 border-b border-zinc-50 pb-5 last:border-b-0 last:pb-0">
                          <label className="block text-sm font-bold text-zinc-800 leading-relaxed">
                            {idx + 1}. {q.question}
                            {q.is_required && <span className="text-red-500 ml-1">*</span>}
                          </label>

                          {/* Render Essay */}
                          {q.question_type === "Essay" && (
                            <textarea
                              rows={3}
                              className="w-full rounded-xl border border-zinc-200 p-3 text-sm text-zinc-900 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                              placeholder="Masukkan jawaban evaluasi..."
                              value={answers[q.id] || ""}
                              onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                              required={q.is_required}
                            />
                          )}

                          {/* Render Scale 1-5 */}
                          {q.question_type === "Scale" && (
                            <div className="flex flex-wrap gap-2.5 pt-1">
                              {[1, 2, 3, 4, 5].map((val) => {
                                const labels = ["Sangat Kurang", "Kurang", "Cukup", "Baik", "Sangat Baik"];
                                const isSelected = Number(answers[q.id]) === val;
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => handleAnswerChange(q.id, String(val))}
                                    className={`flex-1 min-w-[70px] py-3 px-2 rounded-xl border text-center transition cursor-pointer select-none ${
                                      isSelected
                                        ? "bg-primary border-primary text-white shadow-xs"
                                        : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                                    }`}
                                  >
                                    <span className="block text-base font-extrabold font-mono">{val}</span>
                                    <span className="block text-[9px] font-bold mt-0.5 uppercase tracking-wide opacity-80">
                                      {labels[val - 1]}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Render Options */}
                          {q.question_type === "Options" && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              {qOpts.map((opt) => {
                                const isSelected = answers[q.id] === opt;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => handleAnswerChange(q.id, opt)}
                                    className={`py-3 px-4 rounded-xl border text-left text-sm transition cursor-pointer select-none flex items-center justify-between ${
                                      isSelected
                                        ? "bg-primary/5 border-primary text-primary font-bold"
                                        : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                                    }`}
                                  >
                                    <span>{opt}</span>
                                    <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                                      isSelected ? "border-primary bg-primary" : "border-zinc-300"
                                    }`}>
                                      {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-zinc-500 text-sm">Tidak ada pertanyaan di formulir ini.</p>
                  )}
                </div>

                <div className="flex justify-end gap-3 border-t border-zinc-100 pt-5">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setSelectedFeedbackId("");
                      setSelectedPlacementId("");
                      setAnswers({});
                    }}
                    disabled={isSubmitting}
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    variant="solid"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-1.5">
                        <Loader2 className="h-4 w-4 animate-spin" /> Mengirim...
                      </span>
                    ) : "Kirim Jawaban Evaluasi"}
                  </Button>
                </div>
              </div>
            </form>
          ) : (
            <div className="h-full min-h-[300px] bg-zinc-50 border border-dashed border-zinc-300 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
              <ClipboardList size={48} className="text-zinc-400 mb-3" />
              <h4 className="text-base font-bold text-zinc-950">Formulir Evaluasi Belum Terbuka</h4>
              <p className="text-xs text-zinc-500 max-w-sm mt-1">
                Silakan pilih nama siswa binaan dan jenis formulir evaluasi pada kolom sebelah kiri untuk memuat soal pertanyaan.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
      />

      {/* AlertModal Dialog */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant as any}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />
    </div>
  );
}
