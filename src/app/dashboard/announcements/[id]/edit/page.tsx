"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import { useForm } from "react-hook-form";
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
import { getStorageUrl, getErrorMessage } from "@/lib/utils";
import { academicService, systemService } from "@/services";
import PermissionGate from "@/components/auth/PermissionGate";
import { Major, Announcement } from "@/types";
import { toast } from "@/lib/toast";
import { APP_CONFIG } from "@/config/appConfig";

export default function EditAnnouncementPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const announcementId = params.id as string;

  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [targetType, setTargetType] = useState<"all_school" | "specific_majors">("all_school");
  const [selectedMajorIds, setSelectedMajorIds] = useState<number[]>([]);
  const [existingAttachmentPath, setExistingAttachmentPath] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  useEffect(() => {
    setHeaderTitle("Kelola Pengumuman > Edit Pengumuman");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  const [targetAnnouncement, setTargetAnnouncement] = useState<Announcement | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const canUpdate = hasPermission("announcements:update");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AnnouncementInput>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      title: "",
      type: "announcement",
      target_type: "all_school",
      content: "",
      published_at: "",
    },
  });

  const contentType = watch("type");

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMajors = async () => {
      try {
        setIsMajorsLoading(true);
        const res = await academicService.getMajors({ per_page: 20 });
        if (isMounted) {
          setAllMajors(res.data?.data || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsMajorsLoading(false);
        }
      }
    };
    fetchMajors();
    return () => {
      isMounted = false;
    };
  }, [authLoading]);

  useEffect(() => {
    if (authLoading || !announcementId) return;
    let isMounted = true;
    const fetchDetail = async () => {
      try {
        setIsDetailLoading(true);
        setError(null);
        const res = await systemService.getAnnouncementById(announcementId);
        if (isMounted) {
          setTargetAnnouncement(res.data?.data || res.data || null);
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setError(err);
        }
      } finally {
        if (isMounted) {
          setIsDetailLoading(false);
        }
      }
    };
    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [announcementId, authLoading]);

  const formatDateTimeLocal = (isoString?: string) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    const pad = (num: number) => String(num).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
      date.getMinutes()
    )}`;
  };

  useEffect(() => {
    if (targetAnnouncement && allMajors.length > 0) {
      const rawTitle = targetAnnouncement.title ?? "";
      setValue("title", rawTitle.replace(/^\[LOWONGAN\]\s*/i, ""));

      const isVac =
        targetAnnouncement.type === "vacancy" ||
        rawTitle.toUpperCase().includes("[LOWONGAN]") ||
        rawTitle.toUpperCase().includes("LOWONGAN") ||
        (targetAnnouncement.content ?? "").toLowerCase().includes("lowongan");
      setValue("type", isVac ? "vacancy" : "announcement");

      const currentTargetType =
        targetAnnouncement.target_type ||
        (targetAnnouncement.majors && targetAnnouncement.majors.length > 0 ? "specific_majors" : "all_school");
      const scopeVal = currentTargetType as "all_school" | "specific_majors";
      setTargetType(scopeVal);
      setValue("target_type", scopeVal);

      if (targetAnnouncement.majors && targetAnnouncement.majors.length > 0) {
        const ids = targetAnnouncement.majors.map((m) => (typeof m === "object" ? m.id : (m as number)));
        setSelectedMajorIds(ids);
      }

      let rawContent = targetAnnouncement.content ?? "";
      const targetRegex = /\n\nTarget Jurusan: \[(.*?)\]/;
      const match = rawContent.match(targetRegex);
      if (match) {
        rawContent = rawContent.replace(targetRegex, "");
      }
      setValue("content", rawContent);

      if (targetAnnouncement.published_at) {
        setValue("published_at", formatDateTimeLocal(targetAnnouncement.published_at));
      }

      if (targetAnnouncement.attachment) {
        const att = targetAnnouncement.attachment;
        setExistingAttachmentPath(typeof att === "string" ? att : att.file_path);
      }
    }
  }, [targetAnnouncement, allMajors, setValue]);

  const onSubmit = async (data: AnnouncementInput) => {
    if (isSavingRef.current) return;

    if (targetType === "specific_majors" && selectedMajorIds.length === 0) {
      toast.error("Silakan pilih minimal satu Jurusan Sasaran.", "Validasi Gagal");
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);

    try {
      let finalTitle = data.title.trim();
      if (data.type === "vacancy" && !finalTitle.toUpperCase().includes("[LOWONGAN]")) {
        finalTitle = `[LOWONGAN] ${finalTitle}`;
      }

      let finalContent = data.content.trim();
      if (targetType === "specific_majors" && selectedMajorIds.length > 0) {
        const selectedNames = allMajors
          .filter((m) => selectedMajorIds.includes(m.id))
          .map((m) => m.name)
          .join(", ");
        finalContent = `${finalContent}\n\nTarget Jurusan: [${selectedNames}]`;
      } else {
        finalContent = `${finalContent}\n\nTarget Jurusan: [Semua Jurusan]`;
      }

      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("title", finalTitle);
      formData.append("content", finalContent);
      formData.append("type", data.type.toLowerCase());
      formData.append("target_type", targetType);

      if (targetType === "specific_majors") {
        selectedMajorIds.forEach((id) => {
          formData.append("major_ids[]", String(id));
        });
      }

      if (data.published_at) {
        formData.append("published_at", new Date(data.published_at).toISOString());
      }
      if (attachmentFile instanceof File) {
        formData.append("attachment_file", attachmentFile);
      }

      await systemService.updateAnnouncement(announcementId, formData);

      sessionStorage.setItem("alert_message_success", `Informasi '${data.title}' berhasil disimpan.`);
      router.push("/dashboard/announcements");
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err), "Gagal Menyimpan");
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const isLoading = authLoading || isMajorsLoading || isDetailLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (error || !targetAnnouncement) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-red-800 animate-in fade-in max-w-2xl mx-auto">
        <h3 className="text-base font-bold">Data Pengumuman Tidak Ditemukan</h3>
        <p className="text-sm mt-2 text-red-600 font-semibold leading-relaxed">
          Gagal mengambil data dari server atau pengumuman tidak terdaftar di database.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => router.push("/dashboard/announcements")}>
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Informasi & Lowongan PKL #${announcementId}`}
          subtitle="Perbarui data pengumuman atau info lowongan DUDI untuk siswa."
          backUrl="/dashboard/announcements"
          icon={Megaphone}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label="Tipe Informasi *"
              id="announcement_type"
              value={contentType}
              onChange={(e) => setValue("type", e.target.value as "announcement" | "vacancy")}
              error={errors.type?.message}
              options={[
                { value: "announcement", label: "Pengumuman Sekolah / Jadwal PKL" },
                { value: "vacancy", label: "Lowongan Prakerin Industri (DUDI)" },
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
              value={targetType}
              onChange={(val) => {
                const typeVal = val as "all_school" | "specific_majors";
                setTargetType(typeVal);
                setValue("target_type", typeVal);
                if (typeVal === "all_school") {
                  setSelectedMajorIds([]);
                }
              }}
              label="Target Sasaran Penerima"
            />

            {targetType === "specific_majors" && (
              <div className="space-y-2 pt-1">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-600 block">
                  Pilih Jurusan Sasaran <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-48 overflow-y-auto border border-zinc-200 rounded-lg p-3 bg-zinc-50/50">
                  {allMajors.map((m) => {
                    const isChecked = selectedMajorIds.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={`flex items-center gap-2.5 rounded-md border p-2 text-xs font-semibold transition select-none ${
                          isChecked ? "bg-primary text-white border-primary" : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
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

              <FileUpload
                label={`Berkas Lampiran Pendukung (Maks ${APP_CONFIG.maxFileUploadSize / 1024 / 1024}MB)`}
                accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                onFileChange={(file) => {
                  if (file && file.size > APP_CONFIG.maxFileUploadSize) {
                    toast.error(
                      `Maksimal ukuran lampiran dokumen adalah ${APP_CONFIG.maxFileUploadSize / 1024 / 1024}MB.`,
                      "Ukuran File Terlalu Besar"
                    );
                    return;
                  }
                  setAttachmentFile(file);
                  if (file) setExistingAttachmentPath(null);
                }}
                fileName={attachmentFile?.name}
              />
              {existingAttachmentPath && !attachmentFile && (
                <div className="flex items-center gap-1 mt-1 text-zinc-500 font-semibold text-sm">
                  <FileText size={14} />
                  <a
                    href={getStorageUrl(existingAttachmentPath)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    Unduh Dokumen Lama
                  </a>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-4 border-t border-zinc-100 justify-end">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/announcements")}>
                Batal
              </Button>

              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={isSaving}
                  isLoading={isSaving}
                  className="flex justify-center items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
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
