"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";

import { Plus, Trash2, FileText, ListPlus, Loader2 } from "lucide-react";
import { feedbackService } from "@/services";

interface QuestionInput {
  question_text: string;
  type: "Options" | "Essay" | "Scale";
  options: string[];
  is_required: boolean;
}

export default function EditSchoolFeedbackPage() {
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Feedback > Ubah Feedback");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isSuperAdmin = hasRole("Super Admin");
  const canUpdate = isSuperAdmin || hasPermission("school-feedbacks:update");
  const canRead = isSuperAdmin || hasPermission("school-feedbacks:read");



  const [title, setTitle] = useState("");
  const [targetRole, setTargetRole] = useState("Student");
  const [isActive, setIsActive] = useState(true);
  const [questions, setQuestions] = useState<QuestionInput[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading || !canRead || !id) return;
    fetchFeedback();
  }, [id, canRead, authLoading]);

  const fetchFeedback = async () => {
    try {
      setIsLoadingData(true);
      const res = await feedbackService.getSchoolFeedbackById(id);
      const data = res.data?.data || res.data;
      setTitle(data.title ?? "");
      setTargetRole(data.target_role || "Student");
      setIsActive(data.is_active !== false);
      const dataRec = data as Record<string, unknown>;
      const rawQuestions = Array.isArray(data.questions) ? data.questions : (Array.isArray(dataRec.items) ? dataRec.items : []);
      const mappedQuestions = rawQuestions.map((q: Record<string, unknown>) => {
        const rawType = ((q.question_type || q.type || "Essay") as string).toString();
        const lowerType = rawType.toLowerCase();
        let resolvedType: "Options" | "Essay" | "Scale" = "Essay";

        if (lowerType.includes("option") || lowerType.includes("pilihan") || lowerType === "pg" || lowerType === "multiple_choice") {
          resolvedType = "Options";
        } else if (lowerType.includes("scale") || lowerType.includes("skala")) {
          resolvedType = "Scale";
        } else {
          resolvedType = "Essay";
        }

        let parsedOptions: string[] = [""];
        if (Array.isArray(q.options) && q.options.length > 0) {
          parsedOptions = q.options as string[];
        } else if (typeof q.options === "string" && (q.options as string).trim()) {
          try {
            const parsed = JSON.parse(q.options as string);
            if (Array.isArray(parsed) && parsed.length > 0) {
              parsedOptions = parsed as string[];
            }
          } catch {
            // fallback
          }
        }

        return {
          question_text: (q.question_text as string) ?? (q.question as string) ?? (q.text as string) ?? "",
          type: resolvedType,
          options: parsedOptions,
          is_required: q.is_required !== false,
        };
      });
      setQuestions(mappedQuestions.length > 0 ? mappedQuestions : [{ question_text: "", type: "Essay", options: [""], is_required: true }]);
    } catch (err: unknown) {
      toast.error("Gagal memuat data feedback.");
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleAddQuestion = () => {
    setQuestions(prev => [...prev, { question_text: "", type: "Essay", options: [""], is_required: true }]);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length === 1) {
      toast.info("Formulir wajib memiliki minimal 1 pertanyaan.");
      return;
    }
    setQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const handleQuestionChange = (index: number, field: keyof QuestionInput, value: unknown) => {
    setQuestions(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddOption = (qIndex: number) => {
    setQuestions(prev => {
      const updated = [...prev];
      updated[qIndex].options = [...updated[qIndex].options, ""];
      return updated;
    });
  };

  const handleOptionChange = (qIndex: number, optIndex: number, value: string) => {
    setQuestions(prev => {
      const updated = [...prev];
      const opts = [...updated[qIndex].options];
      opts[optIndex] = value;
      updated[qIndex].options = opts;
      return updated;
    });
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    setQuestions(prev => {
      const updated = [...prev];
      const opts = updated[qIndex].options.filter((_, i) => i !== optIndex);
      updated[qIndex].options = opts.length > 0 ? opts : [""];
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!title.trim()) {
      toast.error("Judul formulir feedback wajib diisi.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim()) {
        toast.error(`Pertanyaan #${i + 1} belum diisi.`);
        return;
      }
      if (q.type === "Options") {
        const validOpts = q.options.filter(o => o.trim() !== "");
        if (validOpts.length < 2) {
          toast.error(`Pertanyaan pilihan ganda #${i + 1} harus memiliki minimal 2 opsi.`);
          return;
        }
      }
    }

    try {
      setIsSubmitting(true);
      const formattedQuestions = questions.map(q => ({
        question_text: q.question_text.trim(),
        type: q.type,
        options: q.type === "Options" ? q.options.filter(o => o.trim() !== "") : null,
        is_required: q.is_required,
      }));

      await feedbackService.updateSchoolFeedback(id, {
        title: title.trim(),
        target_role: targetRole,
        is_active: isActive,
        questions: formattedQuestions,
      });

      sessionStorage.setItem("alert_message_success", "Formulir feedback berhasil diperbarui.");
      router.push("/dashboard/feedbacks");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Gagal memperbarui feedback.";
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoadingData) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!canUpdate) {
    return (
      <div className="text-center py-24 text-zinc-400 text-sm italic">
        Anda tidak memiliki wewenang untuk mengubah feedback ini.
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate}>
    <div className="space-y-6 animate-in fade-in duration-200 w-full">


      <SubpageHeader
        title={`Ubah Formulir Feedback: ${title || "..."}`}
        subtitle="Edit judul, target responden, dan butir pertanyaan evaluasi."
        backUrl="/dashboard/feedbacks"
        icon={FileText}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3 flex items-center gap-2">
            Konfigurasi Utama Feedback
          </h2>

          <Input label="Judul Formulir Feedback *" placeholder="Contoh: Evaluasi Mitra PKL 2026" value={title} onChange={(e) => setTitle(e.target.value)} required />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select label="Target Responden *" value={targetRole} onChange={(e) => setTargetRole(e.target.value)}
              options={[
                { value: "Student", label: "Siswa Magang" },
                { value: "CompanySupervisor", label: "Pembimbing Industri / DUDI" },
                { value: "SchoolSupervisor", label: "Pembimbing Sekolah" },
              ]}
            />
            <Select label="Status Form" value={isActive ? "true" : "false"} onChange={(e) => setIsActive(e.target.value === "true")}
              options={[
                { value: "true", label: "Aktif (Dapat Diisi Responden)" },
                { value: "false", label: "Non-Aktif (Draft)" },
              ]}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
              <ListPlus size={18} />
              Daftar Butir Pertanyaan ({questions.length})
            </h2>
            <Button type="button" variant="outline" size="sm" onClick={handleAddQuestion} className="flex items-center gap-1.5">
              <Plus size={14} />
              Tambah Pertanyaan
            </Button>
          </div>

          {questions.map((q, qIndex) => (
            <div key={qIndex} className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs space-y-4 relative">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider font-mono">Pertanyaan #{qIndex + 1}</span>
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => handleRemoveQuestion(qIndex)} title="Hapus Pertanyaan">
                  <Trash2 size={16} />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Input label="Teks Pertanyaan *" placeholder="Masukkan pertanyaan evaluasi..." value={q.question_text} onChange={(e) => handleQuestionChange(qIndex, "question_text", e.target.value)} required />
                </div>
                <Select label="Tipe Jawaban *" value={q.type} onChange={(e) => handleQuestionChange(qIndex, "type", e.target.value)}
                  options={[
                    { value: "Essay", label: "Teks Bebas / Esai" },
                    { value: "Scale", label: "Skala Penilaian (1 - 5)" },
                    { value: "Options", label: "Pilihan Ganda" },
                  ]}
                />
              </div>

              {q.type === "Options" && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-700 uppercase">Pilihan Opsi Jawaban</span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => handleAddOption(qIndex)}>
                      <Plus size={12} /> Tambah Opsi
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-2">
                        <span className="text-xs font-mono text-zinc-400 font-bold">{optIndex + 1}.</span>
                        <Input placeholder={`Opsi ${optIndex + 1}`} value={opt} onChange={(e) => handleOptionChange(qIndex, optIndex, e.target.value)} />
                        <Button type="button" variant="ghost" size="icon-sm" onClick={() => handleRemoveOption(qIndex, optIndex)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <input type="checkbox" id={`required_${qIndex}`} checked={q.is_required} onChange={(e) => handleQuestionChange(qIndex, "is_required", e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor={`required_${qIndex}`} className="text-xs font-bold text-zinc-700 cursor-pointer">Wajib Diisi</label>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
          <Button type="button" variant="outline" onClick={() => router.push("/dashboard/feedbacks")} disabled={isSubmitting}>Batal</Button>
          <Button type="submit" isLoading={isSubmitting}>Simpan Perubahan</Button>
        </div>
      </form>
    </div>
    </PermissionGate>
  );
}
