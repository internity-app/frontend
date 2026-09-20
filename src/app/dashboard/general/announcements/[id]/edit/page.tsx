"use client";

import React, { useEffect, useState, use } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { announcementSchema, AnnouncementInput } from "@/schemas";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Megaphone, Save, RefreshCw, FileText } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import RadioGroup from "@/components/ui/RadioGroup";
import Checkbox from "@/components/ui/Checkbox";
import Textarea from "@/components/ui/Textarea";
import FileUpload from "@/components/ui/FileUpload";
import { getStorageUrl } from "@/lib/utils";

import PermissionGate from "@/components/auth/PermissionGate";
import { APP_CONFIG } from "@/config/appConfig";
import { useAnnouncementDetailQuery } from '@/hooks/queries/school/announcementsAndVacanciesQueries';
import { useUpdateAnnouncementMutation } from '@/hooks/mutations/school/announcementsAndVacanciesMutations';
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';

export default function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const announcementId = resolvedParams.id;

  const { hasPermission, isLoading: authLoading } = useAuthStore();
  const router = useRouter();

  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  const [selectedMajorIds, setSelectedMajorIds] = useState<number[]>([]);
  const [existingAttachmentPath, setExistingAttachmentPath] = useState<string | null>(null);

  const canUpdate = hasPermission("announcements:update");
  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery({ per_page: 50 }, canUpdate);
  const allMajors = majorsQueryResult?.data || [];

  const { data: targetAnnouncement, isLoading: isDetailLoading } = useAnnouncementDetailQuery(announcementId, !authLoading && Boolean(announcementId));
  const updateAnnouncementMutation = useUpdateAnnouncementMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<AnnouncementInput>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      title: "",
      type: "announcement",
      target_type: "all_school",
      content: "",
      published_at: "",
      expires_at: "",
    },
  });

  const contentType = useWatch({ control, name: "type" });
  const watchTargetType = useWatch({ control, name: "target_type" });

  const formatDateTimeLocal = (isoString?: string) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    const pad = (num: number) => String(num).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
      date.getMinutes()
    )}`;
  };

  useEffect(() => {
    if (targetAnnouncement) {
      const scopeVal = (targetAnnouncement.target_type as "all_school" | "specific_majors") || "all_school";

      if (targetAnnouncement.majors && targetAnnouncement.majors.length > 0) {
        const ids = targetAnnouncement.majors.map((m) => m.id);
        (async () => setSelectedMajorIds(ids))();
      }

      reset({
        title: targetAnnouncement.title ?? "",
        type: (targetAnnouncement.type as "announcement" | "vacancy") || "announcement",
        target_type: scopeVal,
        content: targetAnnouncement.content ?? "",
        published_at: targetAnnouncement.published_at ? formatDateTimeLocal(targetAnnouncement.published_at) : "",
        expires_at: targetAnnouncement.expires_at ? formatDateTimeLocal(targetAnnouncement.expires_at) : "",
      });

      if (targetAnnouncement.attachment) {
        const att = targetAnnouncement.attachment;
        if (typeof att === "string") {
          (async () => setExistingAttachmentPath(att))();
        } else if (typeof att === "object" && att.file_path) {
          (async () => setExistingAttachmentPath(att.file_path || null))();
        }
      }
    }
  }, [targetAnnouncement, reset]);

  const onSubmit = async (data: AnnouncementInput) => {
    try {
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("title", data.title.trim());
      formData.append("content", data.content.trim());
      formData.append("type", data.type);
      formData.append("target_type", data.target_type);

      if (data.target_type === "specific_majors") {
        selectedMajorIds.forEach((id) => {
          formData.append("major_ids[]", String(id));
        });
      }

      if (data.published_at) {
        formData.append("published_at", new Date(data.published_at).toISOString());
      }
      if (data.expires_at) {
        formData.append("expires_at", new Date(data.expires_at).toISOString());
      }
      if (attachmentFile instanceof File) {
        formData.append("attachment_file", attachmentFile);
      }

      await updateAnnouncementMutation.mutateAsync({ id: announcementId, payload: formData });
      router.push("/dashboard/general/announcements");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  const isLoading = authLoading || isMajorsLoading || isDetailLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data pengumuman...</span>
      </div>
    );
  }

  if (!targetAnnouncement) {
    return (
      <div className="rounded-lg border border-red-600/30 bg-red-600/10 p-6 text-center text-red-600 animate-in fade-in max-w-2xl mx-auto">
        <h3 className="text-base font-bold">Data Pengumuman Tidak Ditemukan</h3>
        <p className="text-xs mt-2 text-red-600 font-medium leading-relaxed">
          Gagal mengambil data dari server atau pengumuman tidak terdaftar di database.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => router.push("/dashboard/general/announcements")}>
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/general/announcements">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Informasi & Lowongan PKL #${announcementId}`}
          subtitle="Perbarui data pengumuman atau info lowongan untuk siswa."
          backUrl="/dashboard/general/announcements"
          icon={Megaphone}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-2xs">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
          >
            <Select
              label="Tipe Informasi *"
              id="announcement_type"
              value={contentType}
              onChange={(e) => setValue("type", e.target.value as "announcement" | "vacancy")}
              error={errors.type?.message}
              options={[
                { value: "announcement", label: "Pengumuman Sekolah / Jadwal PKL" },
                { value: "vacancy", label: "Lowongan Prakerin Industri" },
              ]}
            />

            <Input
              label="Judul Informasi *"
              id="announcement_title"
              {...register("title")}
              error={errors.title?.message}
              placeholder={
                contentType === "vacancy" ? "Contoh: PT. Solusi IT - Backend Developer" : "Contoh: Pembekalan Prakerin Tahap 1"
              }
            />

            <RadioGroup
              name="target_type"
              options={[
                { value: "all_school", label: "Semua Jurusan (Lintas Sekolah)" },
                { value: "specific_majors", label: "Jurusan Spesifik" },
              ]}
              value={watchTargetType}
              onChange={(val) => {
                const typeVal = val as "all_school" | "specific_majors";
                setValue("target_type", typeVal);
                if (typeVal === "all_school") {
                  setSelectedMajorIds([]);
                }
              }}
              label="Target Sasaran Penerima"
            />

            {watchTargetType === "specific_majors" && (
              <div className="space-y-2 pt-1">
                <label className="text-xs font-bold uppercase tracking-wider text-navy-internity block">
                  Pilih Jurusan Sasaran <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-48 overflow-y-auto border border-slate-200 rounded-lg p-3 bg-slate-50">
                  {allMajors.map((m) => {
                    const isChecked = selectedMajorIds.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={`flex items-center gap-2.5 rounded-md border p-2 text-xs font-semibold transition select-none ${
                          isChecked ? "bg-teal-internity text-white border-teal-internity" : "bg-white border-slate-200 text-navy-internity hover:bg-slate-50"
                        }`}
                      >
                        <Checkbox
                          id={`major-${m.id}`}
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setSelectedMajorIds(selectedMajorIds.filter((id) => id !== m.id));
                            } else {
                              setSelectedMajorIds([...selectedMajorIds, m.id]);
                            }
                          }}
                          label={`${m.name} (${m.code})`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <Textarea
              label="Isi Pengumuman / Detail Informasi *"
              id="announcement_content"
              rows={6}
              {...register("content")}
              error={errors.content?.message}
              placeholder="Tuliskan isi detail pengumuman atau deskripsi kualifikasi lowongan PKL di sini..."
            />

            <div className="space-y-5">
              <Input
                label="Tanggal Terbit (Opsional)"
                type="datetime-local"
                id="announcement_published"
                {...register("published_at")}
                error={errors.published_at?.message}
              />

              <Input
                label="Batas Waktu / Kedaluwarsa (Opsional)"
                type="datetime-local"
                id="announcement_expires"
                {...register("expires_at")}
                error={errors.expires_at?.message}
              />

              <FileUpload
                label={`Berkas Lampiran Pendukung (Maks ${APP_CONFIG.maxFileUploadSize / 1024 / 1024}MB)`}
                accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                onFileChange={(file) => {
                  setAttachmentFile(file);
                  if (file) setExistingAttachmentPath(null);
                }}
                fileName={attachmentFile?.name}
              />
              {existingAttachmentPath && !attachmentFile && (
                <div className="flex items-center gap-1 mt-1 text-slate-500 font-semibold text-xs font-mono">
                  <FileText size={14} className="text-teal-internity" />
                  <a
                    href={getStorageUrl(existingAttachmentPath)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-700 hover:underline"
                  >
                    Unduh Dokumen Lampiran Lama
                  </a>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-4 border-t border-slate-200 justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/general/announcements")}
                disabled={updateAnnouncementMutation.isPending}
              >
                Batal
              </Button>

              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  isLoading={updateAnnouncementMutation.isPending}
                  className="flex justify-center items-center gap-1.5 cursor-pointer"
                >
                  <Save size={16} />
                  Simpan Perubahan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
