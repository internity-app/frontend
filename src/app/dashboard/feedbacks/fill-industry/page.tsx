"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Loader2, FileText } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Toast from "@/components/ui/Toast";
import PageHeader from "@/components/ui/PageHeader";
import { Feedback } from "@/types";

export default function FillIndustryFeedbackPage() {
  const router = useRouter();
  const { hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Isi Feedback Industri");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canAccess = hasRole("Pembimbing Perusahaan") || hasRole("Mentor") || hasRole("Admin Perusahaan");

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });

  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [isLoadingFeedbacks, setIsLoadingFeedbacks] = useState(true);
  const [searchFeedback, setSearchFeedback] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const successMsg = sessionStorage.getItem("alert_message_success");
      if (successMsg) {
        setToast({ open: true, title: "Berhasil", msg: successMsg, type: "success" });
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading || !canAccess) return;
    fetchFeedbacks();
  }, [authLoading, canAccess]);

  const fetchFeedbacks = async () => {
    try {
      setIsLoadingFeedbacks(true);
      const res = await api.get("/v1/company/feedback-responses");
      const raw = res.data?.data || res.data;
      const data = Array.isArray(raw) ? raw : (raw?.data || []);
      setFeedbacks(Array.isArray(data) ? data : []);
    } catch {
      setFeedbacks([]);
    } finally {
      setIsLoadingFeedbacks(false);
    }
  };

  const filteredFeedbacks = useMemo(() => {
    if (!searchFeedback.trim()) return feedbacks;
    const q = searchFeedback.toLowerCase();
    return feedbacks.filter((f) => f.title.toLowerCase().includes(q));
  }, [feedbacks, searchFeedback]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-zinc-400" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canAccess}>
    <div className="space-y-6 animate-in fade-in duration-200 w-full">
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({ ...prev, open: false }))} />

      <PageHeader
        title="Isi Feedback Industri / DUDI"
        subtitle="Pilih formulir feedback untuk diisi — berikan evaluasi untuk siswa PKL binaan di industri Anda."
        icon={FileText}
      />

      <SearchInput placeholder="Cari feedback..." value={searchFeedback} onChange={setSearchFeedback} />

      {isLoadingFeedbacks ? (
        <div className="flex flex-col items-center justify-center py-24 text-zinc-400 gap-2">
          <Loader2 size={24} className="animate-spin" />
          <span className="text-sm">Memuat feedback...</span>
        </div>
      ) : filteredFeedbacks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-zinc-400 gap-3 bg-white border border-zinc-200 rounded-xl p-8 shadow-xs">
          <ClipboardList size={48} className="text-zinc-300" />
          <p className="text-base font-bold text-zinc-800">Belum ada feedback aktif</p>
          <p className="text-xs text-zinc-500 max-w-sm text-center">Saat ini belum ada formulir feedback industri yang berstatus aktif untuk diisi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFeedbacks.map((fb) => (
            <div key={fb.id} className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs flex items-center justify-between gap-4 hover:border-zinc-300 transition">
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-zinc-900 text-base">{fb.title}</h3>
                <p className="text-xs text-zinc-500 mt-1">{fb.questions?.length || 0} Pertanyaan Evaluasi</p>
              </div>
              <Button variant="solid" size="sm" onClick={() => router.push(`/dashboard/feedbacks/fill-industry/${fb.id}`)}>
                Isi Sekarang
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
    </PermissionGate>
  );
}
