"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { feedbackFormSchema, FeedbackFormInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";


import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { QUESTION_TYPE_OPTIONS, FEEDBACK_TARGET_ROLE_OPTIONS } from "@/constants";
import {  Trash2, FileText, HelpCircle, Save } from "lucide-react";
import { useCreateFeedbackMutation } from "@/hooks/mutations/school/feedbacksMutations";

export default function CreateSchoolFeedbackPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const createFeedbackMutation = useCreateFeedbackMutation();

  const canCreate = hasPermission("feedbacks:create");

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FeedbackFormInput>({
    resolver: zodResolver(feedbackFormSchema),
    defaultValues: {
      title: "",
      target_role: "Student",
      is_active: true,
      questions: [{ question_text: "", type: "Essay", options: [""], is_required: true }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "questions",
  });

  const watchQuestions = useWatch({ control, name: "questions" }) || [];
  const watchedTargetRole = useWatch({ control, name: "target_role" });

  const handleAddOption = (qIndex: number) => {
    const currentQuestions = [...watchQuestions];
    const currentOpts = currentQuestions[qIndex]?.options || [];
    currentQuestions[qIndex].options = [...currentOpts, ""];
    setValue("questions", currentQuestions);
  };


  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    const currentQuestions = [...watchQuestions];
    const currentOpts = (currentQuestions[qIndex]?.options || []).filter((_, i) => i !== optIndex);
    currentQuestions[qIndex].options = currentOpts.length > 0 ? currentOpts : [""];
    setValue("questions", currentQuestions);
  };

  const onSubmit = async (data: FeedbackFormInput) => {
    for (let i = 0; i < data.questions.length; i++) {
      const q = data.questions[i];
      if (q.type === "Options") {
        const validOpts = (q.options || []).filter((o) => o.trim() !== "");
        if (validOpts.length < 2) {
          return;
        }
      }
    }

    const payload = {
      title: data.title.trim(),
      target_role: data.target_role,
      is_active: Boolean(data.is_active),
      questions: data.questions.map((q, idx) => ({
        question_text: q.question_text.trim(),
        type: q.type,
        options: q.type === "Options" ? (q.options || []).filter((o) => o.trim() !== "") : null,
        is_required: Boolean(q.is_required),
        display_order: idx + 1,
      })),
    };

    try {
      await createFeedbackMutation.mutateAsync(payload);
      router.push("/dashboard/general/feedbacks");
    } catch {
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/general/feedbacks">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Buat Kuesioner Feedback Baru"
          subtitle="Susun formulir survei evaluasi umpan balik untuk Siswa, Pembimbing Sekolah, atau Perusahaan Mitra."
          backUrl="/dashboard/general/feedbacks"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-3">
              Informasi Umum Feedback
            </h3>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy-internity">
                  Judul Formulir Feedback <span className="text-red-600">*</span>
                </label>
                <Input
                  placeholder="Misal: Survei Kepuasan Pelaksanaan PKL Gelombang 1 2026"
                  {...register("title")}
                  error={errors.title?.message}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy-internity">
                  Target Feedback Responden <span className="text-red-600">*</span>
                </label>
                <Select
                  value={watchedTargetRole}
                  onChange={(e) => setValue("target_role", e.target.value as FeedbackFormInput["target_role"], { shouldValidate: true })}
                  options={FEEDBACK_TARGET_ROLE_OPTIONS}
                />
                {errors.target_role && (
                  <p className="text-xs text-red-600 font-medium mt-1">{errors.target_role.message}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Checkbox
                id="is_active"
                label="Aktifkan formulir ini (Dapat diisi langsung oleh responden)"
                {...register("is_active")}
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  Daftar Pertanyaan Feedback
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tambahkan pertanyaan evaluasi (Essay, Pilihan Ganda, atau Skala Likert).
                </p>
              </div>

              <Button
                type="button"
                variant="teal-internity"
                onClick={() => append({ question_text: "", type: "Essay", options: [""], is_required: true })}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Save size={14} /> 
                Tambah Pertanyaan
              </Button>
            </div>

            <div className="space-y-6">
              {fields.map((field, qIndex) => {
                const currentType = watchQuestions[qIndex]?.type || "Essay";
                const currentOptions = watchQuestions[qIndex]?.options || [""];

                return (
                  <div key={field.id} className="p-5 rounded-lg border border-slate-200 bg-slate-50 space-y-4 relative group">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-1.5">
                        <HelpCircle size={14} /> Pertanyaan #{qIndex + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={fields.length <= 1}
                        onClick={() => remove(qIndex)}
                        className="text-red-600 disabled:opacity-50 hover:bg-red-600/10 p-1.5"
                        title="Hapus Pertanyaan"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs font-semibold text-navy-internity">
                          Teks Pertanyaan <span className="text-red-600">*</span>
                        </label>
                        <Input
                          placeholder="Tuliskan butir pertanyaan..."
                          {...register(`questions.${qIndex}.question_text`)}
                          error={errors.questions?.[qIndex]?.question_text?.message}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-navy-internity">
                          Tipe Jawaban <span className="text-red-600">*</span>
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
                      <div className="pl-4 border-l-2 border-navy-internity/30 space-y-3 pt-2">
                        <label className="block text-xs font-bold text-navy-internity uppercase tracking-wider">
                          Opsi Pilihan Ganda (Minimal 2 Opsi)
                        </label>
                        {currentOptions.map((optVal, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <Input
                              placeholder={`Pilihan Opsi ${optIdx + 1}`}
                              {...register(`questions.${qIndex}.options.${optIdx}`)}
                            />
                            {currentOptions.length > 2 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveOption(qIndex, optIdx)}
                                className="text-red-600 hover:bg-red-600/10 p-1.5"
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
                          className="text-xs text-navy-internity hover:bg-navy-internity/5 font-semibold"
                        >
                          + Tambah Opsi Pilihan
                        </Button>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <Checkbox
                        id={`required_${qIndex}`}
                        label="Wajib Diisi oleh responden"
                        {...register(`questions.${qIndex}.is_required`)}
                      />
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
              onClick={() => router.push("/dashboard/general/feedbacks")}
              disabled={createFeedbackMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" variant="teal-internity" isLoading={createFeedbackMutation.isPending}>
                  <Save size={14} /> Simpan Feedback Sekolah
                </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}

