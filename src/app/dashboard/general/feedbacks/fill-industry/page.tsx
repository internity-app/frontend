"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Loader2, FileText } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";

import { useCompanyFeedbackResponsesQuery } from "@/hooks/queries/company/feedbacksQueries";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import PageHeader from "@/components/ui/PageHeader";

export default function FillIndustryFeedbackListPage() {
  const { hasPermission, isLoading: authLoading } = useAuthStore();
  const router = useRouter();

  const canAccess = hasPermission("feedbacks:read");

  const [searchFeedback, setSearchFeedback] = useState("");

  const { data: feedbacksQueryResult, isLoading: isLoadingFeedbacks } = useCompanyFeedbackResponsesQuery(
    undefined,
    !authLoading && canAccess
  );

  const feedbacks = useMemo(() => feedbacksQueryResult?.data || [], [feedbacksQueryResult?.data]);

  const filteredFeedbacks = useMemo(() => {
    if (!searchFeedback.trim()) return feedbacks;
    const q = searchFeedback.toLowerCase();
    return feedbacks.filter((f) => f.title.toLowerCase().includes(q));
  }, [feedbacks, searchFeedback]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-slate-500" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canAccess} redirectTo="/dashboard">
    <div className="space-y-6 animate-in fade-in duration-200 w-full">
      <PageHeader
        title="Isi Feedback Industri / DUDI"
        subtitle="Pilih formulir feedback untuk diisi — berikan evaluasi untuk siswa PKL binaan di industri Anda."
        icon={FileText}
      />

      <FilterContainer
        hasActiveFilters={!!searchFeedback}
        onReset={() => setSearchFeedback("")}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          <div className="sm:col-span-2">
            <SearchInput placeholder="Cari feedback..." value={searchFeedback} onChange={setSearchFeedback} />
          </div>
        </div>
      </FilterContainer>

      {isLoadingFeedbacks ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-500 gap-2">
          <Loader2 size={24} className="animate-spin" />
          <span className="text-sm">Memuat feedback...</span>
        </div>
      ) : filteredFeedbacks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-500 gap-3 bg-white border border-slate-200 rounded-lg p-8 shadow-xs">
          <ClipboardList size={48} className="text-slate-500" />
          <p className="text-base font-bold text-navy-internity">Belum ada feedback aktif</p>
          <p className="text-xs text-slate-500 max-w-sm text-center">Saat ini belum ada formulir feedback industri yang berstatus aktif untuk diisi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFeedbacks.map((fb) => (
            <div key={fb.id} className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs flex items-center justify-between gap-4 hover:border-slate-200 transition">
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-navy-internity text-base">{fb.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{fb.questions?.length || 0} Pertanyaan Evaluasi</p>
              </div>
              <Button variant="teal-internity" size="sm" onClick={() => router.push(`/dashboard/general/feedbacks/fill-industry/${fb.id}`)}>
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
