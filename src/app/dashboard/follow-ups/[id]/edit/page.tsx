"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";

import { FileText, Loader2 } from "lucide-react";

export default function EditFollowUpPage() {
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan > Ubah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isSuperAdmin = hasRole("Super Admin");
  const canUpdate = isSuperAdmin || hasPermission("follow-ups:update");
  const canRead = isSuperAdmin || hasPermission("follow-ups:read");

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => setToast({ open: true, title, msg, type });

  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("");
  const [studentInfo, setStudentInfo] = useState("");
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading || !canRead || !id) return;
    fetchData();
  }, [id, canRead, authLoading]);

  const fetchData = async () => {
    try {
      setIsLoadingData(true);
      const res = await api.get(`/v1/school/follow-ups/${id}`);
      const data = res.data?.data || res.data;
      setCategory(data.category || "Coaching");
      setContent(data.content || "");
      setStatus(data.status || "Pending");
      setStudentInfo([data.student_name, data.class_name, data.company_name].filter(Boolean).join(" — "));
    } catch (err: any) {
      showToast("Gagal", "Gagal memuat data catatan.");
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!content.trim()) {
      showToast("Validasi Gagal", "Isi catatan pembinaan wajib diisi.");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.put(`/v1/school/follow-ups/${id}`, {
        category,
        content: content.trim(),
        status,
      });
      sessionStorage.setItem("alert_message_success", "Catatan pembinaan berhasil diperbarui.");
      router.push("/dashboard/follow-ups");
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal menyimpan.";
      showToast("Gagal", errMsg, "error");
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
        Anda tidak memiliki wewenang untuk mengubah catatan pembinaan.
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate}>
    <div className="space-y-6 animate-in fade-in duration-200 max-w-3xl mx-auto">
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({ ...prev, open: false }))} />

      <SubpageHeader
        title="Ubah Catatan Pembinaan"
        subtitle={studentInfo}
        backUrl="/dashboard/follow-ups"
        icon={FileText}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3">
            Informasi Catatan
          </h2>

          {studentInfo && (
            <p className="text-sm text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-lg px-3.5 py-2">
              {studentInfo}
            </p>
          )}

          <Select
            label="Kategori"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: "Recommendation", label: "Rekomendasi" },
              { value: "Coaching", label: "Pembinaan" },
              { value: "Note", label: "Catatan" },
              { value: "Evaluation", label: "Evaluasi" },
            ]}
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
              Isi Catatan *
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              placeholder="Tulis catatan pembinaan..."
              className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white resize-y"
            />
          </div>

          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: "Pending", label: "Belum Selesai" },
              { value: "Completed", label: "Selesai" },
            ]}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
          <Button type="button" variant="outline" onClick={() => router.push("/dashboard/follow-ups")} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </div>
    </PermissionGate>
  );
}
