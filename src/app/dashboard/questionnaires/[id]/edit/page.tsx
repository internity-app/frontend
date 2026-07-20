"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useQueryClient } from "@tanstack/react-query";
import { useQuestionnaireDetailQuery } from "@/hooks/queries/useQuestionnaireQueries";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { 
  HelpCircle, 
  Save, 
  X, 
  Plus, 
  Trash2, 
  Sparkles,
  RefreshCw
} from "lucide-react";

interface QuestionItem {
  id?: number;
  question: string;
  question_type: "essay" | "choice" | "scale";
  is_required: boolean;
  display_order: number;
}

export default function EditQuestionnairePage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();

  const id = params?.id ? parseInt(params.id as string) : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [title, setTitle] = useState("");
  const [targetRole, setTargetRole] = useState("Student");
  const [isActive, setIsActive] = useState(true);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  // Guard access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("questionnaires:update");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Setup Kuesioner > Edit Kuesioner");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch questionnaire details
  const { data: questionnaireDetail, isLoading: isDetailLoading, isError } = useQuestionnaireDetailQuery(id, !authLoading && !!id);

  // Populate data when query completes
  useEffect(() => {
    if (questionnaireDetail) {
      setTitle(questionnaireDetail.title || "");
      setTargetRole(questionnaireDetail.target_role || "Student");
      setIsActive(Boolean(questionnaireDetail.is_active));
      
      const mappedQuestions = questionnaireDetail.questions?.map((q: any) => ({
        id: q.id,
        question: q.question || "",
        question_type: q.question_type || "essay",
        is_required: Boolean(q.is_required),
        display_order: Number(q.display_order || 1)
      })) || [];
      
      // Sort mapped questions by display order initially
      mappedQuestions.sort((a: any, b: any) => a.display_order - b.display_order);
      setQuestions(mappedQuestions);
    }
  }, [questionnaireDetail]);

  const showAlert = (title: string, message: string, type: "error" | "warning" = "error") => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  // Add new question row
  const handleAddQuestion = () => {
    const nextOrder = questions.length > 0 ? Math.max(...questions.map(q => q.display_order)) + 1 : 1;
    setQuestions(prev => [
      ...prev,
      { question: "", question_type: "essay", is_required: true, display_order: nextOrder }
    ]);
  };

  // Remove question row
  const handleRemoveQuestion = (index: number) => {
    setQuestions(prev => prev.filter((_, idx) => idx !== index));
  };

  // Change individual field
  const handleFieldChange = (index: number, field: keyof QuestionItem, value: any) => {
    setQuestions(prev => prev.map((q, idx) => {
      if (idx === index) {
        return { ...q, [field]: value };
      }
      return q;
    }));
  };

  // Load Preset Questionnaire Questions
  const loadPreset = (presetType: "student" | "company" | "parent") => {
    if (presetType === "student") {
      setTargetRole("Student");
      setQuestions([
        { question: "Materi pelajaran di sekolah sangat menunjang penyelesaian tugas-tugas PKL di DUDI.", question_type: "scale", is_required: true, display_order: 1 },
        { question: "Fasilitas kerja dan keselamatan kerja (K3) di tempat PKL sangat memadai.", question_type: "scale", is_required: true, display_order: 2 },
        { question: "Apakah Anda mendapatkan uang saku, makan siang, atau uang transportasi dari perusahaan?", question_type: "choice", is_required: true, display_order: 3 },
        { question: "Tuliskan kendala teknis terbesar yang Anda hadapi selama pelaksanaan PKL.", question_type: "essay", is_required: true, display_order: 4 }
      ]);
    } else if (presetType === "company") {
      setTargetRole("CompanySupervisor");
      setQuestions([
        { question: "Siswa PKL memiliki kedisiplinan waktu dan kepatuhan aturan kerja yang tinggi.", question_type: "scale", is_required: true, display_order: 1 },
        { question: "Siswa memiliki penguasaan materi kejuruan dasar yang memuaskan.", question_type: "scale", is_required: true, display_order: 2 },
        { question: "Apakah kompetensi siswa secara umum sudah sesuai dengan kebutuhan standar industri Anda?", question_type: "choice", is_required: true, display_order: 3 },
        { question: "Berikan masukan materi pelajaran kompetensi yang harus ditambahkan di kurikulum sekolah.", question_type: "essay", is_required: false, display_order: 4 }
      ]);
    } else if (presetType === "parent") {
      setTargetRole("Parent");
      setQuestions([
        { question: "Sekolah memberikan informasi pra-PKL dan pembekalan yang cukup jelas bagi orang tua.", question_type: "scale", is_required: true, display_order: 1 },
        { question: "Saya merasa pelaksanaan program PKL meningkatkan kemandirian dan keterampilan anak saya.", question_type: "scale", is_required: true, display_order: 2 },
        { question: "Tuliskan saran perbaikan administrasi PKL sekolah untuk periode berikutnya.", question_type: "essay", is_required: false, display_order: 3 }
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      showAlert("Validasi Gagal", "Judul kuesioner wajib diisi.");
      return;
    }

    if (questions.length === 0) {
      showAlert("Validasi Gagal", "Wajib menambahkan minimal 1 pertanyaan kuesioner.");
      return;
    }

    const hasEmptyQuestion = questions.some(q => !q.question.trim());
    if (hasEmptyQuestion) {
      showAlert("Validasi Gagal", "Semua kolom Pertanyaan wajib diisi.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title: title.trim(),
        target_role: targetRole,
        is_active: isActive,
        questions: questions.map((q, idx) => ({
          question: q.question.trim(),
          question_type: q.question_type,
          is_required: q.is_required,
          display_order: Number(q.display_order || idx + 1)
        }))
      };

      await api.put(`/v1/school/questionnaires/${id}`, payload);

      sessionStorage.setItem("alert_message_success", "Kuesioner evaluasi berhasil diperbarui!");
      queryClient.invalidateQueries({ queryKey: ["questionnaires"] });
      queryClient.invalidateQueries({ queryKey: ["questionnaireDetail", id] });
      
      router.push("/dashboard/questionnaires");
    } catch (err: any) {
      console.error("Failed to update questionnaire:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat memperbarui kuesioner.");
      showAlert("Gagal Menyimpan", errorText);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isDetailLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (isError || !questionnaireDetail) {
    return (
      <div className="p-8 text-center text-zinc-500">
        <p className="font-semibold text-lg">Gagal Memuat Detail Kuesioner</p>
        <p className="text-sm mt-1">Data tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/questionnaires")} className="mt-4">
          Kembali ke Kuesioner
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={closeAlert}
      />

      <SubpageHeader
        title={`Sunting Kuesioner: ${questionnaireDetail.title}`}
        subtitle="Ubah instrumen pertanyaan kuesioner kepuasan dan evaluasi pelaksanaan PKL."
        backUrl="/dashboard/questionnaires"
        icon={HelpCircle}
      />

      {/* Preset Loader */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <span className="text-base font-bold text-zinc-900 flex items-center gap-1.5">
            <Sparkles size={18} className="text-zinc-500" />
            Preset Rancangan Kuesioner
          </span>
          <p className="text-sm text-zinc-500">
            Muat ulang preset daftar pertanyaan standar evaluasi PKL sesuai sasaran responden terpilih.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadPreset("student")}
            className="rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-sm font-bold text-zinc-700 px-4 py-2 transition cursor-pointer"
          >
            Evaluasi Siswa (Respon PKL)
          </button>
          <button
            type="button"
            onClick={() => loadPreset("company")}
            className="rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-sm font-bold text-zinc-700 px-4 py-2 transition cursor-pointer"
          >
            Evaluasi DUDI (Mutu Siswa)
          </button>
          <button
            type="button"
            onClick={() => loadPreset("parent")}
            className="rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-sm font-bold text-zinc-700 px-4 py-2 transition cursor-pointer"
          >
            Umpan Balik Wali Murid
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Header Data Kuesioner */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 pb-6 border-b border-zinc-200">
            
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-zinc-950">Judul Kuesioner Evaluasi <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="cth. Kuesioner Penilaian Mutu Layanan & Relevansi Program PKL"
                required
                className="w-full rounded-md border border-zinc-200 px-3.5 py-2.5 text-base text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-950">Sasaran Pengguna (Target Responden) <span className="text-red-500">*</span></label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                required
                className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-bold"
              >
                <option value="Student">Siswa</option>
                <option value="Parent">Orang Tua</option>
                <option value="SchoolSupervisor">Pembimbing Sekolah</option>
                <option value="CompanySupervisor">Pembimbing Perusahaan</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-5 w-5 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950 cursor-pointer"
              />
              <label htmlFor="isActive" className="text-sm font-bold text-zinc-950 cursor-pointer select-none">
                Terbitkan Kuesioner (Status Aktif)
              </label>
            </div>

          </div>

          {/* Bagian Pertanyaan Dinamis */}
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-zinc-900">Daftar Pertanyaan Evaluasi</h3>
                <p className="text-sm text-zinc-500">Tentukan teks pertanyaan, tipe input jawaban, serta urutan penampilannya.</p>
              </div>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-md px-3 py-2 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer shadow-sm"
              >
                <Plus size={16} />
                Tambah Pertanyaan
              </button>
            </div>

            {/* List Card Dinamis */}
            <div className="space-y-4">
              {questions.map((q, index) => (
                <div 
                  key={index} 
                  className="p-5 bg-zinc-50 rounded-lg border border-zinc-200 border-l-4 border-l-zinc-900 space-y-4 animate-in slide-in-from-top-2 duration-200 shadow-sm"
                >
                  {/* Card Header */}
                  <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                    <span className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider font-mono">
                      Pertanyaan #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(index)}
                      className="inline-flex items-center gap-1 text-sm font-bold text-red-600 hover:bg-red-50 rounded-md px-2.5 py-1.5 transition cursor-pointer border border-transparent hover:border-red-100"
                      title="Hapus Pertanyaan"
                    >
                      <Trash2 size={15} />
                      Hapus
                    </button>
                  </div>

                  {/* Card Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* Teks Pertanyaan (Full Width) */}
                    <div className="md:col-span-12 space-y-1.5">
                      <label className="text-sm font-bold text-zinc-700">Teks Pertanyaan <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => handleFieldChange(index, "question", e.target.value)}
                        placeholder="Tuliskan pertanyaan evaluasi..."
                        required
                        className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 transition placeholder:text-zinc-400"
                      />
                    </div>

                    {/* Tipe Jawaban (Half Width on desktop) */}
                    <div className="md:col-span-6 space-y-1.5">
                      <label className="text-sm font-bold text-zinc-700">Tipe Jawaban <span className="text-red-500">*</span></label>
                      <select
                        value={q.question_type}
                        onChange={(e) => handleFieldChange(index, "question_type", e.target.value)}
                        className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold text-zinc-800"
                      >
                        <option value="essay">Essay / Teks Terbuka</option>
                        <option value="choice">Pilihan Ganda (Ya / Tidak)</option>
                        <option value="scale">Skala Likert (1 - 5)</option>
                      </select>
                    </div>

                    {/* Urutan Tampilan & Wajib Diisi (Split rest) */}
                    <div className="md:col-span-4 space-y-1.5">
                      <label className="text-sm font-bold text-zinc-700">Urutan Tampilan <span className="text-red-500">*</span></label>
                      <input
                        type="number"
                        min={1}
                        value={q.display_order}
                        onChange={(e) => handleFieldChange(index, "display_order", Math.max(1, parseInt(e.target.value) || 1))}
                        required
                        className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-base text-zinc-900 font-bold outline-none focus:border-zinc-500 transition text-center font-mono"
                      />
                    </div>

                    <div className="md:col-span-2 flex items-center md:pt-6 justify-start md:justify-center">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={q.is_required}
                          onChange={(e) => handleFieldChange(index, "is_required", e.target.checked)}
                          className="h-5 w-5 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950 cursor-pointer"
                        />
                        <span className="text-sm font-bold text-zinc-700">Wajib Diisi</span>
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/questionnaires")}
              disabled={isSubmitting}
              className="flex items-center gap-1.5"
            >
              <X size={14} />
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 shadow-sm"
            >
              <Save size={14} />
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
