"use client";

import React, { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { feedbackFormSchema, FeedbackFormInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { toast } from "@/lib/toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";

import { Plus, Trash2, FileText, HelpCircle, Loader2 } from "lucide-react";
import { QUESTION_TYPE_OPTIONS, FEEDBACK_TARGET_ROLE_OPTIONS } from "@/constants";
import { Feedback } from "@/types";
import { useFeedbackDetailQuery } from "@/hooks/queries/useFeedbackQueries";
import { useUpdateFeedbackMutation } from "@/hooks/mutations/useFeedbackMutations";

export default function EditSchoolFeedbackPage() {
  const { isLoading: authLoading, hasPermission } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Feedback > Ubah Feedback");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canUpdate = hasPermission("feedbacks:update");

  const { data: feedbackDetail, isLoading: isDetailLoading } = useFeedbackDetailQuery(id, !authLoading && canUpdate);
  const updateFeedbackMutation = useUpdateFeedbackMutation();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FeedbackFormInput>({
    resolver: zodResolver(feedbackFormSchema),
    defaultValues: {
      title: "",
      target_role: "Student",
      is_active: true,
      questions: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "questions",
  });

  const watchQuestions = watch("questions") || [];

  useEffect(() => {
    if (feedbackDetail) {
      const data = feedbackDetail as Feedback;
      setValue("title", data.title ?? "");
      setValue("target_role", (data.target_role as FeedbackFormInput["target_role"]) || "Student");
      setValue("is_active", data.is_active !== false);

      const rawQuestions = data.questions || [];
      if (rawQuestions.length > 0) {
        const mappedQuestions = rawQuestions.map((q) => {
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
          }

          return {
            question_text: (q.question_text || q.question || "").trim(),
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
  }, [feedbackDetail, setValue]);

  const handleAddOption = (qIndex: number) => {
    const currentQuestions = [...watchQuestions];
    const currentOpts = currentQuestions[qIndex]?.options || [];
    currentQuestions[qIndex].options = [...currentOpts, ""];
    setValue("questions", currentQuestions);
  };

  const handleOptionChange = (qIndex: number, optIndex: number, value: string) => {
    const currentQuestions = [...watchQuestions];
    const currentOpts = [...(currentQuestions[qIndex]?.options || [])];
    currentOpts[optIndex] = value;
    currentQuestions[qIndex].options = currentOpts;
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
          toast.error(`Pertanyaan pilihan ganda #${i + 1} harus memiliki minimal 2 opsi pilihan.`);
          return;
        }
      }
    }

    const payload = {
      title: data.title.trim(),
      target_role: data.target_role,
      is_active: Boolean(data.is_active),
      questions: data.questions.map((q) => ({
        question_text: q.question_text.trim(),
        type: q.type,
        options: q.type === "Options" ? (q.options || []).filter((o) => o.trim() !== "") : [],
        is_required: Boolean(q.is_required),
      })),
    };

    try {
      await updateFeedbackMutation.mutateAsync({ id, payload });
      router.push("/dashboard/feedbacks");
    } catch (err: unknown) {
      console.error("Gagal memperbarui kuesioner feedback:", err);
    }
  };

  if (isDetailLoading || authLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center text-zinc-500 gap-2">
        <Loader2 size={24} className="animate-spin text-zinc-400" />
        <span className="text-xs font-medium">Memuat data feedback sekolah...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/feedbacks">
      <div className="space-y-6 w-full pb-12 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Kuesioner Feedback"
          subtitle="Perbarui formulir survei evaluasi umpan balik untuk Siswa, Pembimbing Sekolah, atau Perusahaan Mitra."
          backUrl="/dashboard/feedbacks"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
              Informasi Umum Feedback
            </h3>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">
                  Judul Formulir Feedback <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Misal: Survei Kepuasan Pelaksanaan PKL Gelombang 1 2026"
                  {...register("title")}
                  error={errors.title?.message}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">
                  Target Sasaran Responden <span className="text-red-500">*</span>
                </label>
                <Select
                  value={watch("target_role")}
                  onChange={(e) => setValue("target_role", e.target.value as FeedbackFormInput["target_role"], { shouldValidate: true })}
                  options={FEEDBACK_TARGET_ROLE_OPTIONS}
                />
                {errors.target_role && (
                  <p className="text-xs text-red-500 font-medium mt-1">{errors.target_role.message}</p>
                )}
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
                Aktifkan formulir ini (Dapat diisi langsung oleh responden sasaran)
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                  Daftar Pertanyaan Feedback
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
                  <div key={field.id} className="p-5 rounded-lg border border-zinc-200 bg-zinc-50/50 space-y-4 relative group">
                    <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                      <span className="text-xs font-bold text-navy uppercase tracking-wider flex items-center gap-1.5">
                        <HelpCircle size={14} /> Pertanyaan #{qIndex + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (fields.length <= 1) {
                            toast.info("Formulir feedback minimal harus memiliki 1 pertanyaan.");
                            return;
                          }
                          remove(qIndex);
                        }}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5"
                        title="Hapus Pertanyaan"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs font-semibold text-zinc-700">
                          Teks Pertanyaan <span className="text-red-500">*</span>
                        </label>
                        <Input
                          placeholder="Tuliskan butir pertanyaan..."
                          {...register(`questions.${qIndex}.question_text`)}
                          error={errors.questions?.[qIndex]?.question_text?.message}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-zinc-700">
                          Tipe Jawaban <span className="text-red-500">*</span>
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
                                className="text-red-500 hover:bg-red-50 p-1.5"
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
                      <label htmlFor={`required_${qIndex}`} className="text-xs font-semibold text-zinc-700 cursor-pointer select-none">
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
              onClick={() => router.push("/dashboard/feedbacks")}
              disabled={updateFeedbackMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" variant="solid" isLoading={updateFeedbackMutation.isPending}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
