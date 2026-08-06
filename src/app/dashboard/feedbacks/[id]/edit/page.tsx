"use client";

import React, { useState, useEffect } from "react";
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

import { Plus, Trash2, FileText, ListPlus, Loader2 } from "lucide-react";
import { feedbackService } from "@/services";
import { QUESTION_TYPE_OPTIONS, FEEDBACK_TARGET_ROLE_OPTIONS } from "@/constants";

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

  const canUpdate = hasPermission("feedbacks:create");
  const canRead = hasPermission("feedbacks:read");

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    if (authLoading || !canRead || !id) return;
    let isMounted = true;

    const fetchFeedback = async () => {
      try {
        setIsLoadingData(true);
        const res = await feedbackService.getSchoolFeedbackById(id);
        if (!isMounted) return;

        const data = res.data?.data || res.data;
        setValue("title", data.title ?? "");
        setValue("target_role", data.target_role || "Student");
        setValue("is_active", data.is_active !== false);

        const dataRec = data as Record<string, unknown>;
        const rawQuestions = Array.isArray(data.questions) ? data.questions : Array.isArray(dataRec.items) ? dataRec.items : [];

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
            question_text: ((q.question_text as string) ?? (q.question as string) ?? (q.text as string) ?? "").trim(),
            type: resolvedType,
            options: parsedOptions,
            is_required: q.is_required !== false,
          };
        });

        setValue(
          "questions",
          mappedQuestions.length > 0
            ? mappedQuestions
            : [{ question_text: "", type: "Essay", options: [""], is_required: true }]
        );
      } catch (err: unknown) {
        console.error(err);
        toast.error("Gagal memuat data feedback.");
      } finally {
        if (isMounted) setIsLoadingData(false);
      }
    };

    fetchFeedback();
    return () => {
      isMounted = false;
    };
  }, [id, canRead, authLoading, setValue]);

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
    if (isSubmitting) return;

    for (let i = 0; i < data.questions.length; i++) {
      const q = data.questions[i];
      if (q.type === "Options") {
        const validOpts = (q.options || []).filter((o) => o.trim() !== "");
        if (validOpts.length < 2) {
          toast.error(`Pertanyaan pilihan ganda #${i + 1} harus memiliki minimal 2 opsi.`);
          return;
        }
      }
    }

    try {
      setIsSubmitting(true);
      const formattedQuestions = data.questions.map((q) => ({
        question_text: q.question_text.trim(),
        type: q.type,
        options: q.type === "Options" ? (q.options || []).filter((o) => o.trim() !== "") : null,
        is_required: q.is_required,
      }));

      await feedbackService.updateSchoolFeedback(id, {
        title: data.title.trim(),
        target_role: data.target_role,
        is_active: data.is_active,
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
          title={`Ubah Formulir Feedback: ${watch("title") || "..."}`}
          subtitle="Edit judul, target responden, dan butir pertanyaan evaluasi."
          backUrl="/dashboard/feedbacks"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3 flex items-center gap-2">
              Konfigurasi Utama Feedback
            </h2>

            <Input
              label="Judul Formulir Feedback *"
              placeholder="Contoh: Evaluasi Mitra PKL 2026"
              {...register("title")}
              error={errors.title?.message}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Target Responden *"
                {...register("target_role")}
                error={errors.target_role?.message}
                options={FEEDBACK_TARGET_ROLE_OPTIONS}
              />
              <Select
                label="Status Form *"
                value={watch("is_active") ? "true" : "false"}
                onChange={(e) => setValue("is_active", e.target.value === "true")}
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
                Daftar Butir Pertanyaan ({fields.length})
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ question_text: "", type: "Essay", options: [""], is_required: true })}
                className="flex items-center gap-1.5"
              >
                <Plus size={14} />
                Tambah Pertanyaan
              </Button>
            </div>

            {fields.map((field, qIndex) => (
              <div key={field.id} className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs space-y-4 relative">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider font-mono">
                    Pertanyaan #{qIndex + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      if (fields.length === 1) {
                        toast.info("Formulir wajib memiliki minimal 1 pertanyaan.");
                        return;
                      }
                      remove(qIndex);
                    }}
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
                      {...register(`questions.${qIndex}.question_text`)}
                      error={errors.questions?.[qIndex]?.question_text?.message}
                    />
                  </div>
                  <Select
                    label="Tipe Jawaban *"
                    {...register(`questions.${qIndex}.type`)}
                    options={QUESTION_TYPE_OPTIONS}
                  />
                </div>

                {watchQuestions[qIndex]?.type === "Options" && (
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
                      {(watchQuestions[qIndex]?.options || []).map((opt, optIndex) => (
                        <div key={optIndex} className="flex items-center gap-2">
                          <span className="text-xs font-mono text-zinc-400 font-bold">{optIndex + 1}.</span>
                          <Input
                            placeholder={`Opsi ${optIndex + 1}`}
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
                    checked={watchQuestions[qIndex]?.is_required ?? true}
                    onChange={(e) => {
                      const currentQuestions = [...watchQuestions];
                      currentQuestions[qIndex].is_required = e.target.checked;
                      setValue("questions", currentQuestions);
                    }}
                    className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                  />
                  <label htmlFor={`required_${qIndex}`} className="text-xs font-bold text-zinc-700 cursor-pointer">
                    Wajib Diisi
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/feedbacks")}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <PermissionGate canAccess={canUpdate}>
              <Button type="submit" isLoading={isSubmitting} className="cursor-pointer">
                Simpan Perubahan
              </Button>
            </PermissionGate>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
