"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";

import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  HelpCircle, 
  FileText, 
  ListPlus, 
  CheckSquare 
} from "lucide-react";

interface QuestionInput {
  question_text: string;
  type: "Options" | "Essay" | "Scale";
  options: string[];
  is_required: boolean;
}

export default function CreateSchoolFeedbackPage() {
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();

  const isSuperAdmin = hasRole("Super Admin");
  const canCreate = isSuperAdmin || hasPermission("school-feedbacks:create");

  const [title, setTitle] = useState("");
  const [targetRole, setTargetRole] = useState("Student");
  const [isActive, setIsActive] = useState(true);

  const [questions, setQuestions] = useState<QuestionInput[]>([
    {
      question_text: "",
      type: "Essay",
      options: [""],
      is_required: true
    }
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => {
    setToast({ open: true, title, msg, type });
  };

  const handleAddQuestion = () => {
    setQuestions(prev => [
      ...prev,
      {
        question_text: "",
        type: "Essay",
        options: [""],
        is_required: true
      }
    ]);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length === 1) {
      showToast("Peringatan", "Formulir feedback wajib memiliki minimal 1 pertanyaan.", "info");
      return;
    }
    setQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const handleQuestionChange = (index: number, field: keyof QuestionInput, value: any) => {
    setQuestions(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddOption = (qIndex: number) => {
    setQuestions(prev => {
      const updated = [...prev];
      const currentOpts = updated[qIndex].options || [];
      updated[qIndex].options = [...currentOpts, ""];
      return updated;
    });
  };

  const handleOptionChange = (qIndex: number, optIndex: number, value: string) => {
    setQuestions(prev => {
      const updated = [...prev];
      const currentOpts = [...updated[qIndex].options];
      currentOpts[optIndex] = value;
      updated[qIndex].options = currentOpts;
      return updated;
    });
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    setQuestions(prev => {
      const updated = [...prev];
      const currentOpts = updated[qIndex].options.filter((_, i) => i !== optIndex);
      updated[qIndex].options = currentOpts.length > 0 ? currentOpts : [""];
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;

    if (!title.trim()) {
      showToast("Validasi Gagal", "Silakan isi judul formulir feedback.", "error");
      return;
    }

    // Validate questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim()) {
        showToast("Validasi Gagal", `Pertanyaan #${i + 1} belum diisi.`, "error");
        return;
      }

      if (q.type === "Options") {
        const validOpts = q.options.filter(o => o.trim() !== "");
        if (validOpts.length < 2) {
          showToast("Validasi Gagal", `Pertanyaan pilihan ganda #${i + 1} harus memiliki minimal 2 opsi pilihan.`, "error");
          return;
        }
      }
    }

    try {
      isSubmittingRef.current = true;
      setIsSubmitting(true);

      const formattedQuestions = questions.map(q => ({
        question_text: q.question_text.trim(),
        type: q.type,
        options: q.type === "Options" ? q.options.filter(o => o.trim() !== "") : null,
        is_required: q.is_required
      }));

      const payload = {
        title: title.trim(),
        target_role: targetRole,
        is_active: isActive,
        questions: formattedQuestions
      };

      await api.post("/v1/school/feedbacks", payload);

      if (typeof window !== "undefined") {
        sessionStorage.setItem("alert_message_success", "Formulir feedback sekolah baru berhasil dibuat.");
      }
      router.push("/dashboard/feedbacks");
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal membuat feedback sekolah.";
      showToast("Gagal Menyimpan", errMsg, "error");
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (authLoading) return null;

  if (!canCreate) {
    return (
      <div className="flex min-h-100 flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-zinc-200 shadow-xs">
        <HelpCircle size={48} className="text-zinc-400 mb-3" />
        <h3 className="text-lg font-bold text-zinc-900">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 max-w-sm mt-1">
          Anda tidak memiliki izin untuk membuat formulir Feedback Sekolah.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-4xl mx-auto">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
      />

      <SubpageHeader
        title="Buat Formulir Feedback Sekolah Baru (360-Degree)"
        subtitle="Susun judul, tentukan target responden, dan susun butir-butir pertanyaan evaluasi."
        backUrl="/dashboard/feedbacks"
        icon={FileText}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Configuration Card */}
        <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3 flex items-center gap-2">
            <CheckSquare size={16} className="text-primary" />
            Konfigurasi Utama Feedback
          </h2>

          <Input
            label="Judul Formulir Feedback *"
            placeholder="Contoh: Evaluasi Kelayakan Mitra Perusahaan PKL 2026"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Target Responden *"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              options={[
                { value: "Student", label: "Siswa Magang" },
                { value: "CompanySupervisor", label: "Pembimbing Industri / DUDI" },
                { value: "SchoolSupervisor", label: "Pembimbing Sekolah" }
              ]}
              required
            />

            <Select
              label="Status Form *"
              value={isActive ? "true" : "false"}
              onChange={(e) => setIsActive(e.target.value === "true")}
              options={[
                { value: "true", label: "Aktif (Dapat Diisi Responden)" },
                { value: "false", label: "Non-Aktif (Draft)" }
              ]}
            />
          </div>
        </div>

        {/* Questions Builder Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
              <ListPlus size={18} className="text-primary" />
              Daftar Butir Pertanyaan ({questions.length})
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddQuestion}
              className="flex items-center gap-1.5"
            >
              <Plus size={14} />
              Tambah Pertanyaan
            </Button>
          </div>

          {questions.map((q, qIndex) => (
            <div key={qIndex} className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs space-y-4 relative">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider font-mono">
                  Pertanyaan #{qIndex + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemoveQuestion(qIndex)}
                  title="Hapus Pertanyaan"
                >
                  <Trash2 size={16} />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Input
                    label="Teks Pertanyaan *"
                    placeholder="Masukkan pertanyaan evaluasi..."
                    value={q.question_text}
                    onChange={(e) => handleQuestionChange(qIndex, "question_text", e.target.value)}
                    required
                  />
                </div>

                <Select
                  label="Tipe Jawaban *"
                  value={q.type}
                  onChange={(e) => handleQuestionChange(qIndex, "type", e.target.value)}
                  options={[
                    { value: "Essay", label: "Teks Bebas / Esai" },
                    { value: "Scale", label: "Skala Penilaian (1 - 5)" },
                    { value: "Options", label: "Pilihan Ganda" }
                  ]}
                />
              </div>

              {/* Options Builder for Multiple Choice */}
              {q.type === "Options" && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-700 uppercase">Pilihan Opsi Jawaban</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAddOption(qIndex)}
                    >
                      <Plus size={12} /> Tambah Opsi
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-2">
                        <span className="text-xs font-mono text-zinc-400 font-bold">{optIndex + 1}.</span>
                        <Input
                          placeholder={`Opsi Pilihan ${optIndex + 1}`}
                          value={opt}
                          onChange={(e) => handleOptionChange(qIndex, optIndex, e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleRemoveOption(qIndex, optIndex)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id={`required_${qIndex}`}
                  checked={q.is_required}
                  onChange={(e) => handleQuestionChange(qIndex, "is_required", e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor={`required_${qIndex}`} className="text-xs font-bold text-zinc-700 cursor-pointer">
                  Wajib Diisi oleh Responden
                </label>
              </div>
            </div>
          ))}
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/dashboard/feedbacks")}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            className="flex items-center gap-2"
          >
            Simpan Formulir Feedback
          </Button>
        </div>
      </form>
    </div>
  );
}
