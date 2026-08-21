"use client";

import React, { useEffect } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { dailyReportSchema, DailyReportFormData } from "@/schemas/journalSchema";
import { useCreateDailyReportMutation, useUpdateDailyReportMutation } from "@/hooks/mutations/useJournalMutations";
import { DailyReport } from "@/types";
import { useRouter } from "next/navigation";
import { Loader2, BookOpen } from "lucide-react";
import SubpageHeader from "@/components/ui/SubpageHeader";

interface JournalFormComponentProps {
  initialData?: DailyReport | null;
  placementId?: number | null;
}

export function JournalFormComponent({ initialData, placementId }: JournalFormComponentProps) {
  const isEdit = !!initialData;
  const router = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DailyReportFormData>({
    resolver: zodResolver(dailyReportSchema),
    defaultValues: {
      internship_placement_id: placementId || undefined,
      report_date: "",
      start_time: "",
      end_time: "",
      work_description: "",
      tools: "",
      skills: "",
      obstacles: "",
      solutions: "",
      report_status: "Draft",
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        internship_placement_id: initialData.internship_placement_id,
        report_date: initialData.report_date,
        start_time: initialData.start_time || "",
        end_time: initialData.end_time || "",
        work_description: initialData.work_description || "",
        tools: initialData.tools || "",
        skills: initialData.skills || "",
        obstacles: initialData.obstacles || "",
        solutions: initialData.solutions || "",
        report_status: (initialData.report_status as "Pending" | "Approved" | "Rejected" | "Draft") || "Draft",
      });
    } else {
      reset();
      if (placementId) setValue("internship_placement_id", placementId);
    }
  }, [initialData, placementId, reset, setValue]);

  const createMutation = useCreateDailyReportMutation();
  const updateMutation = useUpdateDailyReportMutation(initialData?.id || 0);

  const onSubmit = (formData: DailyReportFormData) => {
    if (isEdit) {
      updateMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/student/journal");
        },
      });
    } else {
      createMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/student/journal");
        },
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <SubpageHeader
        title={isEdit ? "Edit Jurnal Harian" : "Tulis Jurnal Harian"}
        subtitle="Isi form di bawah ini dengan detail pekerjaan Anda hari ini."
        backUrl="/dashboard/student/journal"
        icon={BookOpen}
      />

      <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider">Waktu & Tanggal</h3>
            <div className="bg-bg/50 p-4 rounded-lg space-y-4 border border-border/50">
              <Input
                label="Tanggal Jurnal"
                type="date"
                error={errors.report_date?.message}
                {...register("report_date")}
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Waktu Mulai"
                  type="time"
                  error={errors.start_time?.message}
                  {...register("start_time")}
                />
                <Input
                  label="Waktu Selesai"
                  type="time"
                  error={errors.end_time?.message}
                  {...register("end_time")}
                />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider">Status Laporan</h3>
            <div className="bg-bg/50 p-4 rounded-lg space-y-4 border border-border/50 h-[calc(100%-2rem)] flex flex-col justify-center">
              <div>
                <label className="block text-sm font-medium text-navy mb-2">Simpan Sebagai</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-[:checked]:bg-primary/5 has-[:checked]:border-primary">
                    <input type="radio" value="Draft" className="text-primary focus:ring-primary" {...register("report_status")} />
                    <span className="text-sm font-medium">Draft</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-[:checked]:bg-primary/5 has-[:checked]:border-primary">
                    <input type="radio" value="Submitted" className="text-primary focus:ring-primary" {...register("report_status")} />
                    <span className="text-sm font-medium">Selesai (Kirim)</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-bold text-navy uppercase tracking-wider">Aktivitas Utama</h3>
          <Textarea
            label="Deskripsi Pekerjaan"
            placeholder="Jelaskan aktivitas atau pekerjaan yang Anda lakukan hari ini secara detail..."
            rows={4}
            error={errors.work_description?.message}
            {...register("work_description")}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Textarea
            label="Alat/Teknologi yang Digunakan"
            placeholder="Contoh: VS Code, React, Mesin Bubut, dll."
            rows={3}
            error={errors.tools?.message}
            {...register("tools")}
          />
          <Textarea
            label="Keterampilan yang Dipelajari/Digunakan"
            placeholder="Contoh: Problem solving, UI/Design, dll."
            rows={3}
            error={errors.skills?.message}
            {...register("skills")}
          />
          <Textarea
            label="Kendala / Masalah"
            placeholder="Tuliskan jika ada kendala yang dihadapi (Opsional)"
            rows={3}
            error={errors.obstacles?.message}
            {...register("obstacles")}
          />
          <Textarea
            label="Solusi / Penyelesaian"
            placeholder="Tuliskan bagaimana Anda menyelesaikan kendala tersebut (Opsional)"
            rows={3}
            error={errors.solutions?.message}
            {...register("solutions")}
          />
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-border mt-8">
          <Button type="button" variant="outline" onClick={() => router.push("/dashboard/student/journal")} disabled={isPending}>
            Batal
          </Button>
          <Button type="submit" disabled={isPending} className="min-w-[120px]">
            {isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                Menyimpan...
              </span>
            ) : (
              isEdit ? "Simpan Perubahan" : "Simpan Jurnal"
            )}
          </Button>
        </div>
        </form>
      </div>
    </div>
  );
}
