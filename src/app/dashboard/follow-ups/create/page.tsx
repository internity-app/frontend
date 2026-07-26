"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { InternshipPlacement } from "@/types";

export default function CreateFollowUpPage() {
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan > Tambah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isSuperAdmin = hasRole("Super Admin");
  const canCreate = isSuperAdmin || hasPermission("follow-ups:create");

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => setToast({ open: true, title, msg, type });

  const [placements, setPlacements] = useState<InternshipPlacement[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [placementId, setPlacementId] = useState("");
  const [category, setCategory] = useState("Coaching");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("Pending");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedPlacement = placements.find((p) => p.id === Number(placementId));

  useEffect(() => {
    if (!authLoading && canCreate) {
      fetchPlacements();
    }
  }, [authLoading, canCreate]);

  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const res = await api.get("/v1/school/placements", { params: { per_page: 1000, status: "Active" } });
      const raw = res.data?.data?.data || res.data?.data || res.data || [];
      setPlacements(Array.isArray(raw) ? raw : []);
    } catch {
      setPlacements([]);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!placementId) {
      showToast("Validasi Gagal", "Pilih siswa/penempatan terlebih dahulu.");
      return;
    }
    if (!content.trim()) {
      showToast("Validasi Gagal", "Isi catatan pembinaan wajib diisi.");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post("/v1/school/follow-ups", {
        internship_placement_id: Number(placementId),
        category,
        content: content.trim(),
        status,
      });
      sessionStorage.setItem("alert_message_success", "Catatan pembinaan berhasil dibuat.");
      router.push("/dashboard/follow-ups");
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal menyimpan.";
      showToast("Gagal", errMsg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate canAccess={canCreate}>
    <div className="space-y-6 animate-in fade-in duration-200 max-w-3xl mx-auto">
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({ ...prev, open: false }))} />

      <SubpageHeader
        title="Buat Catatan Pembinaan Baru"
        subtitle="Buat catatan tindak lanjut untuk siswa PKL berdasarkan hasil feedback atau observasi."
        backUrl="/dashboard/follow-ups"
        icon={FileText}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3">
            Informasi Catatan
          </h2>

          {/* Placement */}
          {isLoadingPlacements ? (
            <div className="flex items-center gap-2 text-sm text-zinc-400 py-4"><Loader2 size={16} className="animate-spin" />Memuat data siswa...</div>
          ) : (
            <Select
              label="Siswa PKL *"
              value={placementId}
              onChange={(e) => setPlacementId(e.target.value)}
              options={[
                { value: "", label: "-- Pilih Siswa --" },
                ...placements.map((p) => ({
                  value: String(p.id),
                  label: `${p.student?.full_name || `Siswa #${p.student_id}`} — ${p.company?.name || "Perusahaan"}`
                })),
              ]}
            />
          )}

          {/* Category */}
          <Select
            label="Kategori *"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: "Recommendation", label: "Rekomendasi" },
              { value: "Coaching", label: "Pembinaan" },
              { value: "Note", label: "Catatan" },
              { value: "Evaluation", label: "Evaluasi" },
            ]}
          />

          {/* Content */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
              Isi Catatan *
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              placeholder="Tulis catatan pembinaan, rekomendasi, atau evaluasi..."
              className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white resize-y"
            />
          </div>

          {/* Status */}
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
            Simpan Catatan
          </Button>
        </div>
      </form>
    </div>
    </PermissionGate>
  );
}
