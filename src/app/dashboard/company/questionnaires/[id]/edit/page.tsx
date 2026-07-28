"use client";

import React, { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { companyService } from "@/services";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { toast } from "@/lib/toast";
import { Company, CompanyQuestionnaireQuestion } from "@/types";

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
import PermissionGate from "@/components/auth/PermissionGate";

interface QuestionInput {
  id?: number;
  question_text: string;
  type: "Options" | "Essay" | "Scale";
  options: string[];
  is_required: boolean;
}

export default function EditCompanyQuestionnairePage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const isSuperAdmin = hasRole("Super Admin");
  const canUpdate = isSuperAdmin || hasPermission("company-questionnaires:update");

  // Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);
  
  // Dynamic Questions
  const [questions, setQuestions] = useState<QuestionInput[]>([]);

  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);
  const isSubmitting = isSaving;
  const setIsSubmitting = setIsSaving;
  const isSubmittingRef = isSavingRef;

  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({ value: String(c.id), label: c.name }));
  }, []);

  useEffect(() => {
    setHeaderTitle("Master Perusahaan > Edit Kuesioner Evaluasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch Companies & Questionnaire Detail
  useEffect(() => {
    if (authLoading || !id) return;
    let isMounted = true;

    const fetchInitialData = async () => {
      try {
        setIsDetailLoading(true);
        const qRes = await companyService.getQuestionnaireById(id);
        if (!isMounted) return;

        const questionnaire = qRes.data?.data || qRes.data;

        if (questionnaire) {
          setTitle(questionnaire.title ?? "");
          setIsActive(questionnaire.is_active ?? true);
          setSelectedCompanyId(questionnaire.company_id ? questionnaire.company_id.toString() : "");
          const qRec = (questionnaire as unknown) as Record<string, unknown>;
          setSelectedCompanyLabel((qRec.company as Record<string, unknown>)?.name as string || "");

          const qList = questionnaire.questions || (qRec.items as CompanyQuestionnaireQuestion[]) || (qRec.question_list as CompanyQuestionnaireQuestion[]) || [];
          if (qList.length > 0) {
            setQuestions(
              qList.map((qItem: unknown) => {
                const q = (qItem as unknown) as Record<string, unknown>;
                const rawType = (q.type || q.question_type || "Essay").toString();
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
                  id: q.id as number | undefined,
                  question_text: (q.question_text as string) ?? (q.question as string) ?? (q.text as string) ?? "",
                  type: resolvedType,
                  options: parsedOptions,
                  is_required: q.is_required !== false
                };
              })
            );
          } else {
            setQuestions([{ question_text: "", type: "Essay", options: [""], is_required: true }]);
          }
        }
      } catch (err: unknown) {
        console.error("Gagal mengambil detail kuesioner:", err);
        const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
        toast.error(axiosErr?.response?.data?.message || "Data kuesioner tidak ditemukan.");
      } finally {
        if (isMounted) setIsDetailLoading(false);
      }
    };

    fetchInitialData();
    return () => { isMounted = false; };
  }, [id, authLoading]);

  // Handlers for questions array
  const handleAddQuestion = () => {
    setQuestions(prev => [
      ...prev,
      { question_text: "", type: "Essay", options: [""], is_required: true }
    ]);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length === 1) {
      toast.error("Minimal harus ada 1 butir pertanyaan.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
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
      toast.error("Judul kuesioner tidak boleh kosong.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!selectedCompanyId) {
      toast.error("Silakan pilih Perusahaan Mitra tujuan.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    // Validate questions
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].question_text.trim()) {
        toast.error(`Teks pertanyaan #${i + 1} belum diisi.`);
        isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
      }
      if (questions[i].type === "Options") {
        const validOpts = (questions[i].options || []).filter(o => o.trim().length > 0);
        if (validOpts.length < 2) {
          toast.error(`Pertanyaan #${i + 1} tipe pilihan ganda minimal harus memiliki 2 opsi.`);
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

      await companyService.updateQuestionnaire(id, payload);
      sessionStorage.setItem("alert_message_success", `Formulir kuesioner '${title.trim()}' berhasil diperbarui.`);
      router.push("/dashboard/company/questionnaires");
    } catch (err: unknown) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Gagal memperbarui kuesioner.";
      toast.error(errMsg);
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
  return (
    <PermissionGate canAccess={canUpdate}>
    <div className="w-full space-y-6">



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
            <div className="md:col-span-2">
              <AsyncSelect
                label="Perusahaan Mitra Target *"
                placeholder="Ketik nama perusahaan mitra..."
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setSelectedCompanyId(val);
                  setSelectedCompanyLabel(opt?.label || "");
                }}
                fetchOptions={fetchCompanyOptions}
              />
            </div>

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
                      onChange={(e) => handleQuestionChange(qIdx, "type", e.target.value as QuestionInput["type"])}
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
    </PermissionGate>
  );
}