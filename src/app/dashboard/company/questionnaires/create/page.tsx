"use client";

import React, { useRef, useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { questionnaireService, companyService } from "@/services";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { toast } from "@/lib/toast";
import { Company } from "@/types";

import { 
  HelpCircle, 
  Plus, 
  Trash2, 
  Save, 
  ArrowLeft, 
  ListPlus, 
  CheckSquare, 
  FileText
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface QuestionInput {
  question_text: string;
  type: "Options" | "Essay" | "Scale";
  options: string[];
  is_required: boolean;
}

export default function CreateCompanyQuestionnairePage() {
  const { user, isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Kuesioner Perusahaan > Tambah Kuesioner");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);
  
  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canCreate = isSuperAdmin || hasPermission("company-questionnaires:create");

  // Companies (for Super Admin)
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const isSubmittingRef = useRef(false);


  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchCompanies = async () => {
      try {
        const res = await companyService.getSchoolCompanies();
        if (isMounted) {
          setCompaniesList(res.data?.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchCompanies();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);
  
  // Dynamic Questions
  const [questions, setQuestions] = useState<QuestionInput[]>([
    { question_text: "", type: "Essay", options: [""], is_required: true }
  ]);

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

      await questionnaireService.createQuestionnaire(payload);
      sessionStorage.setItem("alert_message_success", `Formulir kuesioner '${title.trim()}' berhasil dibuat.`);
      router.push("/dashboard/company/questionnaires");
    } catch (err: unknown) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Gagal membuat kuesioner.";
      toast.error(errMsg);
    }
  };

  if (authLoading) return null;

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/questionnaires">
    <div className="w-full space-y-6">


      <SubpageHeader
        title="Tambah Kuesioner Perusahaan"
        subtitle="Buat formulir kuesioner kustom untuk pemantauan rutin siswa magang di instansi perusahaan."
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
              <Select
                label="Perusahaan Mitra Target"
                required
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                options={[
                  { value: "", label: "-- Pilih Perusahaan Mitra --" },
                  ...companiesList.map((c: Company) => ({
                    value: c.id.toString(),
                    label: c.name
                  }))
                ]}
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
            {isSubmitting ? "Menyimpan..." : "Simpan Kuesioner"}
          </Button>
        </div>
      </form>
    </div>
    </PermissionGate>
  );
}