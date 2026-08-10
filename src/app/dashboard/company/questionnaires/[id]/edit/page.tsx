"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { questionnaireFormSchema, QuestionnaireFormInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { companyService } from "@/services";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { toast } from "@/lib/toast";
import { Company, CompanyQuestionnaire } from "@/types";
import { QUESTION_TYPE_OPTIONS } from "@/constants";
import { HelpCircle, Plus, Trash2, FileText, Loader2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useCompanyQuestionnaireDetailQuery } from "@/hooks/queries/useCompanyQuestionnaireQueries";
import { useUpdateCompanyQuestionnaireMutation } from "@/hooks/mutations/useCompanyQuestionnaireMutations";

export default function EditCompanyQuestionnairePage() {
  const { isLoading: authLoading, hasPermission, hasRoleType, user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const canUpdate = hasPermission("company-questionnaires:update");
  const isSchoolManagement = hasRoleType("school");
  const authCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;

  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");

  const { data: questionnaireDetail, isLoading: isDetailLoading } = useCompanyQuestionnaireDetailQuery(id, !authLoading && canUpdate);
  const updateQuestionnaireMutation = useUpdateCompanyQuestionnaireMutation();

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

  useEffect(() => {
    if (questionnaireDetail) {
      const questionnaire = questionnaireDetail as CompanyQuestionnaire;
      setValue("title", questionnaire.title ?? "");
      setValue("is_active", questionnaire.is_active ?? true);
      
      const targetCompanyId = questionnaire.company_id || (!isSchoolManagement ? authCompanyId : null);
      setValue("company_id", targetCompanyId ? String(targetCompanyId) : "", { shouldValidate: true });

      if (questionnaire.company?.name) {
        setSelectedCompanyLabel(questionnaire.company.name);
      }

      const qList = questionnaire.questions || [];
      if (qList.length > 0) {
        const mappedQuestions = qList.map((q) => {
          const rawType = (q.question_type || q.type || "Essay").toString();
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
          }

          return {
            question_text: (q.question || "").trim(),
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
  }, [questionnaireDetail, setValue]);

  const fetchCompanyOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await companyService.getCompanies({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({ value: String(c.id), label: c.name }));
  }, []);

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
    for (let i = 0; i < data.questions.length; i++) {
      const q = data.questions[i];
      if (q.type === "Options") {
        const validOpts = (q.options || []).filter((o) => o.trim().length > 0);
        if (validOpts.length < 2) {
          toast.info(`Pertanyaan #${i + 1} bertipe Pilihan Ganda harus memiliki minimal 2 pilihan opsi.`);
          return;
        }
      }
    }

    const payload = {
      company_id: Number(data.company_id),
      title: data.title.trim(),
      is_active: data.is_active,
      questions: data.questions.map((q, index) => ({
        question_text: q.question_text.trim(),
        type: q.type,
        options: q.type === "Options" ? (q.options || []).filter((o) => o.trim().length > 0) : null,
        is_required: Boolean(q.is_required),
        display_order: index + 1,
      })),
    };

    try {
      await updateQuestionnaireMutation.mutateAsync({ id, payload });
      router.push("/dashboard/company/questionnaires");
    } catch (err: unknown) {
      console.error("Gagal memperbarui kuesioner:", err);
    }
  };

  if (isDetailLoading || authLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center text-text-muted gap-2">
        <Loader2 size={24} className="animate-spin text-text-muted" />
        <span className="text-xs font-medium">Memuat data kuesioner industri...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/questionnaires">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Kuesioner Industri"
          subtitle="Perbarui butir pertanyaan evaluasi kinerja & umpan balik untuk pembimbing industri."
          backUrl="/dashboard/company/questionnaires"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
              Informasi Utama Kuesioner
            </h3>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {isSchoolManagement && (
                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-navy">
                    Perusahaan Mitra (DUDI) <span className="text-danger">*</span>
                  </label>
                  <AsyncSelect
                    placeholder="Cari & pilih perusahaan..."
                    value={selectedCompanyId}
                    initialLabel={selectedCompanyLabel}
                    onChange={(val, opt) => {
                      setValue("company_id", val, { shouldValidate: true });
                      setSelectedCompanyLabel(opt?.label || "");
                    }}
                    fetchOptions={fetchCompanyOptions}
                  />
                  {errors.company_id && (
                    <p className="text-xs text-danger font-medium mt-1">{errors.company_id.message}</p>
                  )}
                </div>
              )}

              <div className={`space-y-1.5 ${isSchoolManagement ? "" : "sm:col-span-2"}`}>
                <label className="block text-sm font-semibold text-navy">
                  Judul Kuesioner / Survei <span className="text-danger">*</span>
                </label>
                <Input
                  placeholder="Misal: Evaluasi Kepuasan Bimbingan Industri Q1 2026"
                  {...register("title")}
                  error={errors.title?.message}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="is_active"
                className="w-4 h-4 rounded border-border text-navy focus:ring-navy cursor-pointer"
                {...register("is_active")}
              />
              <label htmlFor="is_active" className="text-sm font-semibold text-navy cursor-pointer select-none">
                Aktifkan kuesioner ini sekarang (Dapat diakses & diisi oleh user terkait)
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                  Daftar Butir Pertanyaan
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Tambahkan pertanyaan evaluasi (Essay, Pilihan Ganda, atau Skala Likert).
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ question_text: "", type: "Essay", options: [""], is_required: true })}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={14} />
                Tambah Pertanyaan
              </Button>
            </div>

            <div className="space-y-6">
              {fields.map((field, qIndex) => {
                const currentType = watchQuestions[qIndex]?.type || "Essay";
                const currentOptions = watchQuestions[qIndex]?.options || [""];

                return (
                  <div key={field.id} className="p-5 rounded-lg border border-border bg-bg space-y-4 relative group">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="text-xs font-bold text-navy uppercase tracking-wider flex items-center gap-1.5">
                        <HelpCircle size={14} /> Pertanyaan #{qIndex + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (fields.length <= 1) {
                            toast.info("Kuesioner minimal harus memiliki 1 butir pertanyaan.");
                            return;
                          }
                          remove(qIndex);
                        }}
                        className="text-danger hover:text-danger hover:bg-danger/10 p-1.5"
                        title="Hapus Pertanyaan"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs font-semibold text-text-muted">
                          Teks Pertanyaan <span className="text-danger">*</span>
                        </label>
                        <Input
                          placeholder="Tuliskan butir pertanyaan..."
                          {...register(`questions.${qIndex}.question_text`)}
                          error={errors.questions?.[qIndex]?.question_text?.message}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-text-muted">
                          Tipe Jawaban <span className="text-danger">*</span>
                        </label>
                        <Select
                          value={currentType}
                          onChange={(e) => {
                            const val = e.target.value as "Essay" | "Options" | "Scale";
                            setValue(`questions.${qIndex}.type`, val);
                          }}
                          options={QUESTION_TYPE_OPTIONS}
                        />
                      </div>
                    </div>

                    {currentType === "Options" && (
                      <div className="pl-4 border-l-2 border-navy/30 space-y-3 pt-2">
                        <label className="block text-xs font-bold text-navy uppercase tracking-wider">
                          Opsi Pilihan Ganda (Minimal 2 Opsi)
                        </label>
                        {currentOptions.map((optVal, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <Input
                              placeholder={`Pilihan Opsi ${optIdx + 1}`}
                              value={optVal}
                              onChange={(e) => handleOptionChange(qIndex, optIdx, e.target.value)}
                            />
                            {currentOptions.length > 2 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveOption(qIndex, optIdx)}
                                className="text-danger hover:bg-danger/10 p-1.5"
                              >
                                <Trash2 size={14} />
                              </Button>
                            )}
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAddOption(qIndex)}
                          className="text-xs text-navy hover:bg-navy/5 font-semibold"
                        >
                          + Tambah Opsi Pilihan
                        </Button>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id={`required_${qIndex}`}
                        className="w-4 h-4 rounded border-border text-navy focus:ring-navy cursor-pointer"
                        {...register(`questions.${qIndex}.is_required`)}
                      />
                      <label htmlFor={`required_${qIndex}`} className="text-xs font-semibold text-text-muted cursor-pointer select-none">
                        Wajib Diisi oleh responden
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/company/questionnaires")}
              disabled={updateQuestionnaireMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" variant="solid" isLoading={updateQuestionnaireMutation.isPending}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}