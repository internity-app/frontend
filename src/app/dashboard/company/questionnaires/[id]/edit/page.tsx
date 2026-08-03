"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { questionnaireFormSchema, QuestionnaireFormInput } from "@/schemas";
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
import { QUESTION_TYPE_OPTIONS } from "@/constants";

import { HelpCircle, Plus, Trash2, Save, ListPlus, CheckSquare, FileText, Loader2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

export default function EditCompanyQuestionnairePage() {
  const { isLoading: authLoading, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const canUpdate = hasPermission("company-questionnaires:update");

  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<QuestionnaireFormInput>({
    resolver: zodResolver(questionnaireFormSchema),
    defaultValues: {
      company_id: "",
      title: "",
      is_active: true,
      questions: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "questions",
  });

  const selectedCompanyId = watch("company_id");
  const watchQuestions = watch("questions") || [];

  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({ value: String(c.id), label: c.name }));
  }, []);

  useEffect(() => {
    setHeaderTitle("Master Perusahaan > Edit Kuesioner Evaluasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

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
          setValue("title", questionnaire.title ?? "");
          setValue("is_active", questionnaire.is_active ?? true);
          setValue("company_id", questionnaire.company_id ? questionnaire.company_id.toString() : "");
          const qRec = questionnaire as unknown as Record<string, unknown>;
          setSelectedCompanyLabel(((qRec.company as Record<string, unknown>)?.name as string) || "");

          const qList =
            questionnaire.questions ||
            (qRec.items as CompanyQuestionnaireQuestion[]) ||
            (qRec.question_list as CompanyQuestionnaireQuestion[]) ||
            [];

          if (qList.length > 0) {
            const mappedQuestions = qList.map((qItem: unknown) => {
              const q = qItem as unknown as Record<string, unknown>;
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
                question_text: ((q.question_text as string) ?? (q.question as string) ?? (q.text as string) ?? "").trim(),
                type: resolvedType,
                options: parsedOptions,
                is_required: q.is_required !== false,
              };
            });
            setValue("questions", mappedQuestions);
          } else {
            setValue("questions", [{ question_text: "", type: "Essay", options: [""], is_required: true }]);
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
    return () => {
      isMounted = false;
    };
  }, [id, authLoading, setValue]);

  const handleAddOption = (questionIndex: number) => {
    const currentQuestions = [...watchQuestions];
    const currentOpts = currentQuestions[questionIndex]?.options || [];
    currentQuestions[questionIndex].options = [...currentOpts, ""];
    setValue("questions", currentQuestions);
  };

  const handleOptionChange = (questionIndex: number, optionIndex: number, val: string) => {
    const currentQuestions = [...watchQuestions];
    const opts = [...(currentQuestions[questionIndex]?.options || [])];
    opts[optionIndex] = val;
    currentQuestions[questionIndex].options = opts;
    setValue("questions", currentQuestions);
  };

  const handleRemoveOption = (questionIndex: number, optionIndex: number) => {
    const currentQuestions = [...watchQuestions];
    const opts = (currentQuestions[questionIndex]?.options || []).filter((_, i) => i !== optionIndex);
    currentQuestions[questionIndex].options = opts;
    setValue("questions", currentQuestions);
  };

  const onSubmit = async (data: QuestionnaireFormInput) => {
    if (isSavingRef.current) return;

    for (let i = 0; i < data.questions.length; i++) {
      const q = data.questions[i];
      if (q.type === "Options") {
        const validOpts = (q.options || []).filter((o) => o.trim().length > 0);
        if (validOpts.length < 2) {
          toast.error(`Pertanyaan #${i + 1} tipe pilihan ganda minimal harus memiliki 2 opsi.`);
          return;
        }
      }
    }

    isSavingRef.current = true;
    setIsSaving(true);

    try {
      const payload = {
        company_id: data.company_id ? Number(data.company_id) : undefined,
        title: data.title.trim(),
        is_active: data.is_active,
        questions: data.questions.map((q) => ({
          question_text: q.question_text.trim(),
          type: q.type,
          options: q.type === "Options" ? (q.options || []).filter((o) => o.trim().length > 0) : undefined,
          is_required: q.is_required,
        })),
      };

      await companyService.updateQuestionnaire(id, payload);
      sessionStorage.setItem("alert_message_success", `Formulir kuesioner '${data.title.trim()}' berhasil diperbarui.`);
      router.push("/dashboard/company/questionnaires");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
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

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="w-full space-y-6">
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
                    setValue("company_id", val);
                    setSelectedCompanyLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchCompanyOptions}
                />
                {errors.company_id && (
                  <p className="text-xs text-danger font-medium mt-1">{errors.company_id.message}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <Input
                  label="Judul Kuesioner *"
                  placeholder="Contoh: Kuesioner Monitoring Mingguan Siswa Magang"
                  {...register("title")}
                  error={errors.title?.message}
                />
              </div>

              <div>
                <Select
                  label="Status Kuesioner *"
                  value={watch("is_active") ? "1" : "0"}
                  onChange={(e) => setValue("is_active", e.target.value === "1")}
                  options={[
                    { value: "1", label: "Aktif (Dapat Diisi Siswa)" },
                    { value: "0", label: "Non-aktif (Disimpan Sebagai Draf)" },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="w-full rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="text-base font-bold text-zinc-950 flex items-center gap-2">
                <ListPlus size={18} className="text-zinc-700" />
                Butir Soal Pertanyaan ({fields.length})
              </h2>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ question_text: "", type: "Essay", options: [""], is_required: true })}
                className="flex items-center gap-1.5 cursor-pointer text-xs"
              >
                <Plus size={14} />
                Tambah Soal
              </Button>
            </div>

            <div className="space-y-6">
              {fields.map((field, qIdx) => (
                <div key={field.id} className="p-5 rounded-xl border border-zinc-200 bg-zinc-50/50 space-y-4 relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-zinc-700 bg-zinc-200 px-2.5 py-1 rounded-md">
                      Pertanyaan #{qIdx + 1}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        if (fields.length === 1) {
                          toast.error("Minimal harus ada 1 butir pertanyaan.");
                          return;
                        }
                        remove(qIdx);
                      }}
                      className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition cursor-pointer"
                      title="Hapus Soal Ini"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <Input
                        label="Teks Pertanyaan *"
                        placeholder="Masukkan pertanyaan untuk siswa..."
                        {...register(`questions.${qIdx}.question_text`)}
                        error={errors.questions?.[qIdx]?.question_text?.message}
                      />
                    </div>

                    <div>
                      <Select
                        label="Tipe Jawaban *"
                        {...register(`questions.${qIdx}.type`)}
                        options={QUESTION_TYPE_OPTIONS}
                      />
                    </div>
                  </div>

                  {watchQuestions[qIdx]?.type === "Options" && (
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
                        {(watchQuestions[qIdx]?.options || []).map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder={`Opsi #${optIdx + 1}`}
                              value={opt}
                              onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                              className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-500 outline-none"
                            />
                            {(watchQuestions[qIdx]?.options || []).length > 1 && (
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
                      checked={watchQuestions[qIdx]?.is_required ?? true}
                      onChange={(e) => {
                        const currentQuestions = [...watchQuestions];
                        currentQuestions[qIdx].is_required = e.target.checked;
                        setValue("questions", currentQuestions);
                      }}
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
              disabled={isSaving}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}