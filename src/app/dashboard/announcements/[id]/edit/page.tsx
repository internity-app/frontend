"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import { useAllMajorsQuery } from "@/hooks/queries/useClassQueries";
import { useAnnouncementDetailQuery } from "@/hooks/queries/useAnnouncementQueries";
import { useUpdateAnnouncementMutation } from "@/hooks/mutations/useAnnouncementMutations";
import { Megaphone, Save, ArrowLeft, RefreshCw, Upload, FileText } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";

export default function EditAnnouncementPage() {
  const { user, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const announcementId = params.id as string;

  // Form states
  const [title, setTitle] = useState("");
  const [contentType, setContentType] = useState<"announcement" | "vacancy">("announcement");
  const [content, setContent] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [targetMajorId, setTargetMajorId] = useState("");
  const [existingAttachmentPath, setExistingAttachmentPath] = useState<string | null>(null);
  
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState({
    open: false,
    title: "",
    msg: "",
    type: "success" as "success" | "info" | "error"
  });

  // Guard access: only allowed for school roles
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi") || hasPermission("announcements:create");
      if (!allowed) {
        router.push("/dashboard/announcements");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Edit Informasi Pengumuman");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch majors for targeting
  const { data: allMajors = [], isLoading: isMajorsLoading } = useAllMajorsQuery(!authLoading);

  // Fetch specific announcement detail
  const { data: targetAnnouncement, isLoading: isDetailLoading, error } = useAnnouncementDetailQuery(
    announcementId,
    !authLoading && !!announcementId
  );

  const formatDateTimeLocal = (isoString?: string) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    const pad = (num: number) => String(num).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  // Sync form states from loaded details
  useEffect(() => {
    if (targetAnnouncement && allMajors.length > 0) {
      // 1. Sync Title (and determine vacancy type if prefixed with [LOWONGAN])
      const rawTitle = targetAnnouncement.title || "";
      setTitle(rawTitle.replace(/^\[LOWONGAN\]\s*/i, ""));
      
      const isVac = rawTitle.toUpperCase().includes("[LOWONGAN]") || 
                    rawTitle.toUpperCase().includes("LOWONGAN") ||
                    (targetAnnouncement.content || "").toLowerCase().includes("lowongan");
      setContentType(isVac ? "vacancy" : "announcement");

      // 2. Sync Content and parse Target Jurusan
      let rawContent = targetAnnouncement.content || "";
      const targetRegex = /\n\nTarget Jurusan: \[(.*?)\]/;
      const match = rawContent.match(targetRegex);
      
      if (match) {
        const majorName = match[1];
        const matchingMajorObj = allMajors.find((m: any) => m.name === majorName);
        if (matchingMajorObj) {
          setTargetMajorId(String(matchingMajorObj.id));
        }
        // Strip the target metadata footer from content edit textarea
        rawContent = rawContent.replace(targetRegex, "");
      }
      setContent(rawContent);

      // 3. Sync Date
      if (targetAnnouncement.published_at) {
        setPublishedAt(formatDateTimeLocal(targetAnnouncement.published_at));
      }

      // 4. Sync Attachment
      if (targetAnnouncement.attachment) {
        setExistingAttachmentPath(targetAnnouncement.attachment.file_path || targetAnnouncement.attachment);
      }
    }
  }, [targetAnnouncement, allMajors]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast("Ukuran File Terlalu Besar", "Maksimal ukuran lampiran dokumen adalah 5MB.", "error");
        e.target.value = "";
        return;
      }
      setAttachmentFile(file);
      setExistingAttachmentPath(null);
    }
  };

  const updateMutation = useUpdateAnnouncementMutation(announcementId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      showToast("Judul Wajib", "Silakan masukkan judul pengumuman.", "error");
      return;
    }
    if (!content.trim()) {
      showToast("Isi Wajib", "Silakan masukkan isi pengumuman.", "error");
      return;
    }

    setIsSaving(true);
    try {
      // Format title: prepend [LOWONGAN] if type is vacancy
      let finalTitle = title.trim();
      if (contentType === "vacancy" && !finalTitle.toUpperCase().includes("[LOWONGAN]")) {
        finalTitle = `[LOWONGAN] ${finalTitle}`;
      }

      // Format content to include target major metadata
      let finalContent = content.trim();
      if (targetMajorId) {
        const majorObj = allMajors.find((m: any) => String(m.id) === targetMajorId);
        if (majorObj) {
          finalContent = `${finalContent}\n\nTarget Jurusan: [${majorObj.name}]`;
        }
      } else {
        finalContent = `${finalContent}\n\nTarget Jurusan: [Semua Jurusan]`;
      }

      const payload = {
        title: finalTitle,
        content: finalContent,
        published_at: publishedAt ? new Date(publishedAt).toISOString() : undefined,
        attachment_file: attachmentFile || undefined
      };

      await updateMutation.mutateAsync(payload);

      showToast("Pengumuman Diperbarui", `Informasi '${title}' berhasil disimpan.`, "success");

      setTimeout(() => {
        router.push("/dashboard/announcements");
      }, 1000);
    } catch (err: any) {
      console.error(err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const isLoading = authLoading || isMajorsLoading || isDetailLoading;
  const isKaprog = hasRole("Kaprog/Kaprodi");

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
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

      {/* Header bar */}
      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/announcements")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
          title="Kembali"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Megaphone size={20} className="text-zinc-500" />
            Edit Informasi & Lowongan PKL #{announcementId}
          </h2>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Perbarui data pengumuman atau info lowongan DUDI untuk siswa.
          </p>
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5">
          
          <Select
            label="Tipe Informasi"
            required
            id="announcement_type"
            value={contentType}
            onChange={(e) => setContentType(e.target.value as "announcement" | "vacancy")}
            options={[
              { value: "announcement", label: "Pengumuman Sekolah / Jadwal PKL" },
              { value: "vacancy", label: "Lowongan Prakerin Industri (DUDI)" }
            ]}
          />

          <Input
            label="Judul Informasi"
            required
            id="announcement_title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={contentType === "vacancy" ? "Contoh: PT. Solusi IT - Backend Developer" : "Contoh: Pembekalan Prakerin Tahap 1"}
          />

          {/* Sasaran Target Jurusan */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-950">Target Sasaran Jurusan <span className="text-red-500">*</span></label>
            <select
              value={targetMajorId}
              onChange={(e) => setTargetMajorId(e.target.value)}
              disabled={isKaprog}
              required
              className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer disabled:bg-zinc-50 disabled:text-zinc-400 font-semibold"
            >
              <option value="">Semua Jurusan (Lintas Kompetensi)</option>
              {allMajors.map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.code})
                </option>
              ))}
            </select>
            {isKaprog && (
              <p className="text-sm text-zinc-500 font-semibold leading-relaxed">
                * Akun Kaprog dibatasi memposting hanya untuk siswa di jurusan sendiri ({user?.profile?.major_name}).
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-950">Isi Pengumuman / Detail Informasi <span className="text-red-500">*</span></label>
            <textarea
              id="announcement_content"
              rows={6}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tuliskan isi detail pengumuman atau deskripsi kualifikasi lowongan PKL di sini..."
              className="w-full rounded-md border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition font-medium"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Tanggal Terbit (Opsional)"
              type="datetime-local"
              id="announcement_published"
              value={publishedAt}
              onChange={(e) => setPublishedAt(e.target.value)}
            />

            {/* Attachment File upload */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-950">Berkas Lampiran Pendukung (Maks 5MB)</label>
              <div className="relative border border-zinc-200 rounded-md p-2 flex items-center justify-between bg-white">
                <span className="text-sm text-zinc-500 truncate max-w-[200px] font-semibold leading-relaxed">
                  {attachmentFile 
                    ? attachmentFile.name 
                    : (existingAttachmentPath ? "Dokumen Terlampir Saat Ini" : "Pilih dokumen (PDF, Docx, JPEG)...")}
                </span>
                <label className="bg-zinc-100 border border-zinc-200 text-zinc-700 hover:bg-zinc-200 px-3 py-1.5 rounded-md text-sm font-bold cursor-pointer transition flex items-center gap-1.5">
                  <Upload size={14} />
                  Ganti Berkas
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
              {existingAttachmentPath && (
                <div className="flex items-center gap-1 mt-1 text-zinc-500 font-semibold text-sm">
                  <FileText size={14} />
                  <a 
                    href={`${process.env.NEXT_PUBLIC_API_URL || "http://140.245.108.151"}/storage/${existingAttachmentPath}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    Unduh Dokumen Lama
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-4 border-t border-zinc-100 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/announcements")}
            >
              Batal
            </Button>
            
            <Button
              type="submit"
              variant="solid"
              disabled={isSaving}
              isLoading={isSaving}
              className="flex justify-center items-center gap-1.5"
            >
              <Save size={14} />
              Simpan Perubahan
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
