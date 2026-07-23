"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { Megaphone, Save, ArrowLeft, RefreshCw, Upload } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";
import { api } from "@/lib/api";

export default function CreateAnnouncementPage() {
  const { user, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Form states
  const [title, setTitle] = useState("");
  const [contentType, setContentType] = useState<"announcement" | "vacancy">("announcement");
  const [content, setContent] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  
  // Target Scope states
  const [targetType, setTargetType] = useState<"all_school" | "specific_majors">("all_school");
  const [selectedMajorIds, setSelectedMajorIds] = useState<number[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const [toast, setToast] = useState({
    open: false,
    title: "",
    msg: "",
    type: "success" as "success" | "info" | "error"
  });

  // Guard access: require announcements:create permission or Super Admin
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("announcements:create");
      if (!allowed) {
        router.push("/dashboard/announcements");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Kelola Pengumuman > Tambah Pengumuman");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [allMajors, setAllMajors] = useState<any[]>([]);
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMajors = async () => {
      try {
        setIsMajorsLoading(true);
        const res = await api.get("/v1/school/majors", { params: { per_page: 10 } });
        if (isMounted) {
          setAllMajors(res.data?.data?.data || res.data?.data || []);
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
    return () => { isMounted = false; };
  }, [authLoading]);

  // Auto-scoping for Kaprog
  useEffect(() => {
    if (user && hasRole("Kaprog/Kaprodi") && allMajors.length > 0) {
      const userMajorName = user?.profile?.major_name;
      if (userMajorName) {
        const majorObj = allMajors.find((m: any) => m.name === userMajorName);
        if (majorObj) {
          setTargetType("specific_majors");
          setSelectedMajorIds([majorObj.id]);
        }
      }
    }
  }, [user, allMajors, hasRole]);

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
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!title.trim()) {
      showToast("Judul Wajib", "Silakan masukkan judul pengumuman.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!content.trim()) {
      showToast("Isi Wajib", "Silakan masukkan isi pengumuman.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (targetType === "specific_majors" && selectedMajorIds.length === 0) {
      showToast("Validasi Gagal", "Silakan pilih minimal satu Jurusan Sasaran.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      let finalTitle = title.trim();
      if (contentType === "vacancy" && !finalTitle.toUpperCase().includes("[LOWONGAN]")) {
        finalTitle = `[LOWONGAN] ${finalTitle}`;
      }

      let finalContent = content.trim();
      if (targetType === "specific_majors" && selectedMajorIds.length > 0) {
        const selectedNames = allMajors
          .filter((m: any) => selectedMajorIds.includes(m.id))
          .map((m: any) => m.name)
          .join(", ");
        finalContent = `${finalContent}\n\nTarget Jurusan: [${selectedNames}]`;
      } else {
        finalContent = `${finalContent}\n\nTarget Jurusan: [Semua Jurusan]`;
      }

      const formData = new FormData();
      formData.append("title", finalTitle);
      formData.append("content", finalContent);
      formData.append("type", contentType.toLowerCase());
      formData.append("target_type", targetType);
      
      if (targetType === "specific_majors") {
        selectedMajorIds.forEach(id => {
          formData.append("major_ids[]", String(id));
        });
      }

      if (publishedAt) {
        formData.append("published_at", new Date(publishedAt).toISOString());
      }
      if (attachmentFile) {
        formData.append("attachment_file", attachmentFile);
      }

      await api.post("/v1/school/announcements", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      sessionStorage.setItem("alert_message_success", `Informasi '${title}' berhasil diterbitkan dan notifikasi terkirim.`);
      router.push("/dashboard/announcements");
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
      console.error(err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");

      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const isLoading = authLoading || isMajorsLoading;
  const isKaprog = hasRole("Kaprog/Kaprodi");

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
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
            Buat Informasi & Lowongan PKL
          </h2>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Posting pengumuman baru atau info lowongan DUDI untuk siswa.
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

          {/* Scope Target Type Selection */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-zinc-950">Target Sasaran Penerima <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition ${targetType === "all_school" ? "bg-primary/5 border-primary font-bold text-primary" : "border-zinc-200 bg-white hover:bg-zinc-50"}`}>
                <input
                  type="radio"
                  name="target_type"
                  checked={targetType === "all_school"}
                  onChange={() => {
                    if (!isKaprog) {
                      setTargetType("all_school");
                      setSelectedMajorIds([]);
                    }
                  }}
                  disabled={isKaprog}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <div>
                  <p className="text-sm text-zinc-800">Semua Jurusan (Lintas Sekolah)</p>
                  <p className="text-xs text-zinc-500 font-normal">Informasi ditujukan untuk seluruh siswa tanpa batasan jurusan</p>
                </div>
              </label>

              <label className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition ${targetType === "specific_majors" ? "bg-primary/5 border-primary font-bold text-primary" : "border-zinc-200 bg-white hover:bg-zinc-50"}`}>
                <input
                  type="radio"
                  name="target_type"
                  checked={targetType === "specific_majors"}
                  onChange={() => setTargetType("specific_majors")}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <div>
                  <p className="text-sm text-zinc-800">Jurusan Spesifik</p>
                  <p className="text-xs text-zinc-500 font-normal">Informasi hanya dikirim ke jurusan kompetensi tertentu</p>
                </div>
              </label>
            </div>
          </div>

          {/* Major Checkboxes (Tampil jika specific_majors dipilih) */}
          {targetType === "specific_majors" && (
            <div className="space-y-2 pt-1">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-600 block">
                Pilih Jurusan Sasaran <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-48 overflow-y-auto border border-zinc-200 rounded-lg p-3 bg-zinc-50/50">
                {allMajors.map((m: any) => {
                  const isChecked = selectedMajorIds.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className={`flex items-center gap-2.5 rounded-md border p-2 text-xs font-semibold transition cursor-pointer select-none ${
                        isChecked
                          ? "bg-primary text-white border-primary"
                          : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isKaprog && m.name !== user?.profile?.major_name}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedMajorIds(selectedMajorIds.filter(id => id !== m.id));
                          } else {
                            setSelectedMajorIds([...selectedMajorIds, m.id]);
                          }
                        }}
                        className="h-3.5 w-3.5 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <span>{m.name} ({m.code})</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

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

          <div className="space-y-5">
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
                <span className="text-sm text-zinc-500 truncate max-w-50 font-semibold leading-relaxed">
                  {attachmentFile ? attachmentFile.name : "Pilih dokumen (PDF, Docx, JPEG)..."}
                </span>
                <label className="bg-zinc-100 border border-zinc-200 text-zinc-700 hover:bg-zinc-200 px-3 py-1.5 rounded-md text-sm font-bold cursor-pointer transition flex items-center gap-1.5">
                  <Upload size={14} />
                  Cari Berkas
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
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
              Terbitkan Pengumuman
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
