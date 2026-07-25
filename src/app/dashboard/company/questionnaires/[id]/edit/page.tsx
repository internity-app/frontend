"use client";

import React, { useRef, useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Toast from "@/components/ui/Toast";

import { 
  HelpCircle, 
  Plus, 
  Trash2, 
  Save, 
  ArrowLeft, 
  ListPlus, 
  CheckSquare, 
  FileText,
  Loader2
} from "lucide-react";

interface QuestionInput {
  id?: number;
  question_text: string;
  type: "Options" | "Essay" | "Scale";
  options: string[];
  is_required: boolean;
}

export default function EditCompanyQuestionnairePage() {
  const { user, isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);

  
  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canUpdate = isSuperAdmin || hasPermission("company-questionnaires:update");

  // Companies (for Super Admin)
  const [companiesList, setCompaniesList] = useState<any[]>([]);

  // Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);
  
  // Dynamic Questions
  const [questions, setQuestions] = useState<QuestionInput[]>([]);

  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const isSubmittingRef = useRef(false);
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => {
    setToast({ open: true, title, msg, type });
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Companies & Questionnaire Detail
  useEffect(() => {
    if (authLoading || !id) return;
    let isMounted = true;

    const fetchInitialData = async () => {
      try {
        setIsDetailLoading(true);
        const promises: Promise<any>[] = [api.get(`/v1/company/questionnaires/${id}`)];
        if (isSuperAdmin) {
          promises.push(api.get("/v1/school/companies", { params: { per_page: 10 } }));
        }

        const results = await Promise.all(promises);
        if (!isMounted) return;

        const qRes = results[0];
        const questionnaire = qRes.data?.data || qRes.data;

        if (questionnaire) {
          setTitle(questionnaire.title || "");
          setIsActive(questionnaire.is_active ?? true);
          setSelectedCompanyId(questionnaire.company_id ? questionnaire.company_id.toString() : "");

          const rawQuestions = (questionnaire.questions && questionnaire.questions.length > 0)
            ? questionnaire.questions
            : (questionnaire.company_questionnaire_questions || questionnaire.companyQuestionnaireQuestions || []);

          if (rawQuestions && rawQuestions.length > 0) {
            setQuestions(rawQuestions.map((q: any) => ({
              id: q.id,
              question_text: q.question_text || q.question || "",
              type: (q.type || q.question_type || "Essay") as "Options" | "Essay" | "Scale",
              options: Array.isArray(q.options) && q.options.length > 0 ? q.options : [""],
              is_required: q.is_required ?? true
            })));
          } else {
            setQuestions([{ question_text: "", type: "Essay", options: [""], is_required: true }]);
          }
        }

        if (isSuperAdmin && results[1]) {
          setCompaniesList(results[1].data?.data?.data || results[1].data?.data || []);
        }
      } catch (err: any) {
        console.error("Gagal mengambil detail kuesioner:", err);
        showToast("Error", err.response?.data?.message || "Data kuesioner tidak ditemukan.", "error");
      } finally {
        if (isMounted) setIsDetailLoading(false);
      }
    };

    fetchInitialData();
    return () => { isMounted = false; };
  }, [id, isSuperAdmin, authLoading]);

  // Handlers for questions array
  const handleAddQuestion = () => {
    setQuestions(prev => [
      ...prev,
      { question_text: "", type: "Essay", options: [""], is_required: true }
    ]);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length === 1) {
      showToast("Peringatan", "Minimal harus ada 1 butir pertanyaan.", "error");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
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

  const handleAddOption = (questionIndex: number) => {
    setQuestions(prev => {
      const updated = [...prev];
      const currentOpts = updated[questionIndex].options || [];
      updated[questionIndex].options = [...currentOpts, ""];
      return updated;
    });
  };

  const handleOptionChange = (questionIndex: number, optionIndex: number, val: string) => {
    setQuestions(prev => {
      const updated = [...prev];
      const opts = [...(updated[questionIndex].options || [])];
      opts[optionIndex] = val;
      updated[questionIndex].options = opts;
      return updated;
    });
  };

  const handleRemoveOption = (questionIndex: number, optionIndex: number) => {
    setQuestions(prev => {
      const updated = [...prev];
      const opts = (updated[questionIndex].options || []).filter((_, i) => i !== optionIndex);
      updated[questionIndex].options = opts;
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    if (!title.trim()) {
      showToast("Validasi Gagal", "Judul kuesioner tidak boleh kosong.", "error");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (isSuperAdmin && !selectedCompanyId) {
      showToast("Validasi Gagal", "Super Admin wajib memilih Perusahaan Mitra tujuan.", "error");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    // Validate questions
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].question_text.trim()) {
        showToast("Validasi Gagal", `Teks pertanyaan #${i + 1} belum diisi.`, "error");
        isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
      }
      if (questions[i].type === "Options") {
        const validOpts = (questions[i].options || []).filter(o => o.trim().length > 0);
        if (validOpts.length < 2) {
          showToast("Validasi Gagal", `Pertanyaan #${i + 1} tipe pilihan ganda minimal harus memiliki 2 opsi.`, "error");
          isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
        }
      }
    }

    try {
      setIsSubmitting(true);
      const payload = {
        company_id: selectedCompanyId ? Number(selectedCompanyId) : undefined,
        title: title.trim(),
        is_active: isActive,
        questions: questions.map(q => ({
          question_text: q.question_text.trim(),
          type: q.type,
          options: q.type === "Options" ? q.options.filter(o => o.trim().length > 0) : undefined,
          is_required: q.is_required
        }))
      };

      await api.put(`/v1/company/questionnaires/${id}`, payload);
      sessionStorage.setItem("alert_message_success", `Formulir kuesioner '${title.trim()}' berhasil diperbarui.`);
      router.push("/dashboard/company/questionnaires");
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
                  isSubmittingRef.current = false;
      setIsSubmitting(false);
      const errMsg = err?.response?.data?.message || err?.message || "Gagal memperbarui kuesioner.";
      showToast("Gagal Simpan", errMsg, "error");
    }
  };

  if (authLoading || isDetailLoading) {
    return (
      <div className="flex min-h-100 items-center justify-center p-8 text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>Memuat data kuesioner...</span>
      </div>
    );
  }

  if (!canUpdate) {
    return (
      <div className="flex min-h-100 flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-zinc-200">
        <HelpCircle size={48} className="text-zinc-400 mb-3" />
        <h3 className="text-lg font-bold text-zinc-900">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 max-w-sm mt-1">
          Anda tidak memiliki wewenang untuk menyunting kuesioner ini.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
            <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />


      <SubpageHeader
        title="Sunting Kuesioner Perusahaan"
        subtitle="Perbarui informasi dan daftar butir soal pertanyaan pada formulir kuesioner."
        backUrl="/dashboard/company/questionnaires"
        icon={HelpCircle}
      />

      <form onSubmit={handleSubmit} className="w-full space-y-6">
        {/* Card Informasional Master Kuesioner */}
        <div className="w-full rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-zinc-950 border-b border-zinc-100 pb-3 flex items-center gap-2">
            <FileText size={18} className="text-zinc-700" />
            Informasi Utama Kuesioner
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {isSuperAdmin && (
              <div className="md:col-span-2">
                <Select
                  label="Perusahaan Mitra Target (Khusus Super Admin)"
                  required
                  value={selectedCompanyId}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  options={[
                    { value: "", label: "-- Pilih Perusahaan Mitra --" },
                    ...companiesList.map((c: any) => ({
                      value: c.id.toString(),
                      label: c.name
                    }))
                  ]}
                />
              </div>
            )}

            <div className="md:col-span-2">
              <Input
                label="Judul Kuesioner"
                required
                placeholder="Contoh: Kuesioner Monitoring Mingguan Siswa Magang"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <Select
                label="Status Kuesioner"
                value={isActive ? "1" : "0"}
                onChange={(e) => setIsActive(e.target.value === "1")}
                options={[
                  { value: "1", label: "Aktif (Dapat Diisi Siswa)" },
                  { value: "0", label: "Non-aktif (Disimpan Sebagai Draf)" }
                ]}
              />
            </div>
          </div>
        </div>

        {/* Card Builder Pertanyaan Dinamis */}
        <div className="w-full rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <h2 className="text-base font-bold text-zinc-950 flex items-center gap-2">
              <ListPlus size={18} className="text-zinc-700" />
              Butir Soal Pertanyaan ({questions.length})
            </h2>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddQuestion}
              className="flex items-center gap-1.5 cursor-pointer text-xs"
            >
              <Plus size={14} />
              Tambah Soal
            </Button>
          </div>

          <div className="space-y-6">
            {questions.map((q, qIdx) => (
              <div 
                key={qIdx}
                className="p-5 rounded-xl border border-zinc-200 bg-zinc-50/50 space-y-4 relative group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-zinc-700 bg-zinc-200 px-2.5 py-1 rounded-md">
                    Pertanyaan #{qIdx + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(qIdx)}
                    className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition cursor-pointer"
                    title="Hapus Soal Ini"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <Input
                      label="Teks Pertanyaan"
                      required
                      placeholder="Masukkan pertanyaan untuk siswa..."
                      value={q.question_text}
                      onChange={(e) => handleQuestionChange(qIdx, "question_text", e.target.value)}
                    />
                  </div>

                  <div>
                    <Select
                      label="Tipe Jawaban"
                      value={q.type}
                      onChange={(e) => handleQuestionChange(qIdx, "type", e.target.value as any)}
                      options={[
                        { value: "Essay", label: "Isian Bebas (Essay)" },
                        { value: "Options", label: "Pilihan Ganda (Options)" },
                        { value: "Scale", label: "Skala Penilaian (1 - 5)" }
                      ]}
                    />
                  </div>
                </div>

                {/* Sub-form Opsi Pilihan Ganda */}
                {q.type === "Options" && (
                  <div className="p-4 rounded-lg bg-white border border-zinc-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-zinc-700 flex items-center gap-1.5">
                        <CheckSquare size={14} />
                        Pilihan Opsi Ganda
                      </label>
                      <button
                        type="button"
                        onClick={() => handleAddOption(qIdx)}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={12} />
                        Tambah Opsi
                      </button>
                    </div>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="text"
                            required
                            placeholder={`Opsi #${optIdx + 1}`}
                            value={opt}
                            onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                            className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-500 outline-none"
                          />
                          {q.options.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(qIdx, optIdx)}
                              className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id={`req_${qIdx}`}
                    checked={q.is_required}
                    onChange={(e) => handleQuestionChange(qIdx, "is_required", e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                  />
                  <label htmlFor={`req_${qIdx}`} className="text-xs font-semibold text-zinc-700 cursor-pointer">
                    Wajib diisi oleh siswa magang
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/company/questionnaires")}
            className="cursor-pointer"
          >
            Batal
          </Button>

          <Button
            type="submit"
            variant="solid"
            size="sm"
            disabled={isSubmitting}
            className="flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            <Save size={14} />
            {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </div>
      </form>
    </div>
  );
}
