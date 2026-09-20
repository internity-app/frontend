"use client";

import React, { useEffect } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { dailyReportSchema, DailyReportFormData } from "@/schemas/student/journalSchema";
import { useUpdateDailyReportMutation } from '@/hooks/mutations/school/reportsMutations';
import { useCreateDailyReportMutation } from '@/hooks/mutations/school/reportsMutations';
import { DailyReport } from "@/types";
import { useRouter } from "next/navigation";
import { Loader2, BookOpen, AlertTriangle } from "lucide-react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Image from "next/image";
import { getStorageUrl } from "@/lib/utils";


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
        report_status: initialData.report_status === "Draft" ? "Draft" : "Submitted",
      });
    } else {
      reset({
        internship_placement_id: placementId || undefined,
        report_date: new Date().toISOString().split("T")[0],
        start_time: "08:00",
        end_time: "17:00",
        work_description: "",
        tools: "",
        skills: "",
        obstacles: "",
        solutions: "",
        report_status: "Draft",
      });
      if (placementId) setValue("internship_placement_id", placementId);
    }
  }, [initialData, placementId, reset, setValue]);

  const createMutation = useCreateDailyReportMutation();
  const updateMutation = useUpdateDailyReportMutation(initialData?.id || 0);

  const onSubmit = (formData: DailyReportFormData) => {
    if (isEdit) {
      updateMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/general/journals");
        },
      });
    } else {
      createMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/general/journals");
        },
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <SubpageHeader
        title={isEdit ? "Edit Jurnal Harian" : "Tulis Jurnal Harian"}
        subtitle="Isi formulir di bawah ini dengan rincian kegiatan kerja harian Anda."
        backUrl="/dashboard/general/journals"
        icon={BookOpen}
      />

      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {isEdit && initialData?.report_status === "Revision" && initialData?.feedback && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 text-amber-700 text-sm space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-navy-internity">
                <AlertTriangle size={16} className="text-amber-500 animate-pulse" />
                Catatan Revisi Pembimbing:
              </div>
              <div className="italic font-medium pl-5 text-text-main">&quot;{initialData.feedback}&quot;</div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider">Waktu & Tanggal</h3>
              <div className="bg-slate-50/50 p-4 rounded-lg space-y-4 border border-slate-200/50">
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
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider">Status Pengajuan</h3>
              <div className="bg-slate-50/50 p-4 rounded-lg space-y-4 border border-slate-200/50 h-[calc(100%-2rem)] flex flex-col justify-center">
                <div>
                  <label className="block text-sm font-medium text-navy-internity mb-2">Simpan Sebagai</label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer bg-white hover:bg-slate-50 transition-colors has-checked:bg-teal-internity/5 has-checked:border-teal-internity">
                      <input
                        type="radio"
                        value="Draft"
                        className="text-teal-internity focus:ring-teal-internity"
                        {...register("report_status")}
                      />
                      <span className="text-sm font-medium text-navy-internity">Draft (Simpan Sementara)</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer bg-white hover:bg-slate-50 transition-colors has-checked:bg-teal-internity/5 has-checked:border-teal-internity">
                      <input
                        type="radio"
                        value="Submitted"
                        className="text-teal-internity focus:ring-teal-internity"
                        {...register("report_status")}
                      />
                      <span className="text-sm font-medium text-navy-internity">Kirim untuk Validasi</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider">Aktivitas Utama</h3>
            <Textarea
              label="Deskripsi Pekerjaan / Aktivitas *"
              placeholder="Jelaskan aktivitas atau pekerjaan yang Anda lakukan secara rinci hari ini..."
              rows={4}
              error={errors.work_description?.message}
              {...register("work_description")}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Textarea
              label="Alat / Perangkat / Teknologi yang Digunakan"
              placeholder="Contoh: VS Code, Next.js, Mesin Bubut, Figma, dll."
              rows={3}
              error={errors.tools?.message}
              {...register("tools")}
            />
            <Textarea
              label="Keterampilan yang Dipelajari / Diterapkan"
              placeholder="Contoh: Problem solving, UI design, perbaikan komponen, dll."
              rows={3}
              error={errors.skills?.message}
              {...register("skills")}
            />
            <Textarea
              label="Kendala / Masalah (Opsional)"
              placeholder="Tuliskan kendala teknis atau operasional yang dihadapi jika ada..."
              rows={3}
              error={errors.obstacles?.message}
              {...register("obstacles")}
            />
            <Textarea
              label="Solusi / Pemecahan Masalah (Opsional)"
              placeholder="Tuliskan langkah pemecahan atau solusi atas kendala tersebut..."
              rows={3}
              error={errors.solutions?.message}
              {...register("solutions")}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider">Dokumentasi / Lampiran Foto</h3>
            <div className="bg-slate-50/50 p-4 rounded-lg border border-slate-200/50 space-y-4">
              <input
                type="file"
                multiple
                accept="image/png, image/jpeg, image/jpg"
                className="text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-teal-internity/10 file:text-teal-internity hover:file:bg-teal-internity/20 cursor-pointer w-full"
                onChange={(e) => {
                  if (e.target.files) {
                    setValue("attachments", e.target.files);
                  }
                }}
              />
              <p className="text-xs text-slate-500">Format: JPG, JPEG, PNG. Maksimal 5MB per berkas foto. Dapat memilih beberapa foto kegiatan.</p>

              {isEdit && initialData?.attachments && initialData.attachments.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-200/50">
                  <h4 className="text-xs font-bold text-navy-internity uppercase tracking-wider">Lampiran Foto Terunggah:</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {initialData.attachments.map((file) => {
                      const fileUrl = getStorageUrl(file.file_path);

                      return (
                        <a
                          key={file.id}
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative border border-slate-200 rounded-lg p-2 bg-white hover:border-teal-internity transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-xs"
                          title="Klik untuk melihat berkas"
                        >
                          <Image
                            src={fileUrl}
                            alt={file.file_name}
                            width={120}
                            height={80}
                            className="h-20 w-full object-cover rounded-md mb-1.5"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                              const sibling = (e.target as HTMLElement).nextElementSibling;
                              if (sibling) (sibling as HTMLElement).style.display = 'flex';
                            }}
                          />
                          <div className="hidden h-20 w-full items-center justify-center bg-teal-internity/10 text-teal-internity rounded-md mb-1.5">
                            <BookOpen size={24} />
                          </div>
                          <span className="text-[11px] font-medium text-navy-internity truncate w-full px-1" title={file.file_name}>
                            {file.file_name}
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-200 mt-8">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/general/journals")}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending} isLoading={isPending} className="min-w-32 cursor-pointer">
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  Menyimpan...
                </span>
              ) : isEdit ? (
                "Simpan Perubahan"
              ) : (
                "Simpan Jurnal"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
