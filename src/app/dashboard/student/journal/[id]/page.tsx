"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useDailyReportDetailQuery } from "@/hooks/queries/useJournalQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { Calendar, Clock, FileText, Wrench, Lightbulb, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

export default function StudentJournalDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("daily-reports:read") && hasRoleType("student");

  const { data: response, isLoading, isError } = useDailyReportDetailQuery(id as string);
  
  // Safely extract data depending on Axios and ApiResponse structure
  const rawData = response as unknown as { data?: { data?: import("@/types").DailyReport } | import("@/types").DailyReport };
  let journal = (rawData?.data && "data" in rawData.data ? rawData.data.data : rawData?.data) as import("@/types").DailyReport | undefined;
  // If Laravel wrapped the resource in an extra 'data' key
  if (journal && typeof journal === "object" && "data" in journal && !("report_date" in journal)) {
    journal = (journal as unknown as { data: import("@/types").DailyReport }).data;
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (isError || !journal) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-danger font-semibold">Data jurnal tidak ditemukan atau terjadi kesalahan.</p>
        <Button variant="outline" onClick={() => router.back()}>Kembali</Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Detail Jurnal Harian" 
          subtitle="Rincian kegiatan jurnal PKL Anda"
          action={
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft size={16} className="mr-2" />
              Kembali
            </Button>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between p-5 border border-border rounded-xl bg-white shadow-sm">
              <div>
                <p className="text-xs text-text-muted mb-1 flex items-center gap-1 uppercase font-semibold"><Calendar size={12} /> Tanggal Kegiatan</p>
                <p className="font-bold text-navy text-lg">{journal.report_date}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-text-muted mb-1 flex items-center gap-1 justify-end uppercase font-semibold"><Clock size={12} /> Waktu</p>
                <p className="font-semibold text-navy">{journal.start_time || "-"} s/d {journal.end_time || "-"}</p>
              </div>
            </div>

            <div className="p-5 border border-border rounded-xl bg-white shadow-sm space-y-3">
              <p className="text-xs text-text-muted mb-1 flex items-center gap-1 font-semibold uppercase"><FileText size={12} /> Deskripsi Pekerjaan</p>
              <p className="text-sm text-navy whitespace-pre-wrap leading-relaxed">
                {journal.work_description}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 border border-border rounded-xl bg-white shadow-sm space-y-3">
                <p className="text-xs text-text-muted flex items-center gap-1 font-semibold uppercase"><Wrench size={12} /> Alat & Bahan</p>
                <p className="text-sm text-navy">{journal.tools || "-"}</p>
              </div>
              <div className="p-5 border border-border rounded-xl bg-white shadow-sm space-y-3">
                <p className="text-xs text-text-muted flex items-center gap-1 font-semibold uppercase"><Lightbulb size={12} /> Keterampilan (Skill)</p>
                <p className="text-sm text-navy">{journal.skills || "-"}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 border border-danger/20 rounded-xl bg-danger/5 shadow-sm space-y-3">
                <p className="text-xs text-danger flex items-center gap-1 font-semibold uppercase"><AlertCircle size={12} /> Kendala</p>
                <p className="text-sm text-danger">{journal.obstacles || "-"}</p>
              </div>
              <div className="p-5 border border-success/20 rounded-xl bg-success/5 shadow-sm space-y-3">
                <p className="text-xs text-success flex items-center gap-1 font-semibold uppercase"><CheckCircle2 size={12} /> Solusi</p>
                <p className="text-sm text-success">{journal.solutions || "-"}</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex flex-col gap-4 p-5 border border-border rounded-xl bg-white shadow-sm">
              <div>
                <p className="text-xs text-text-muted mb-2 font-semibold uppercase">Status Persetujuan</p>
                <Badge
                  variant={
                    journal.report_status === "Approved" ? "success" :
                    journal.report_status === "Rejected" ? "danger" :
                    journal.report_status === "Revision" ? "warning" : "neutral"
                  }
                  className="w-full justify-center py-2 text-sm"
                >
                  {journal.report_status}
                </Badge>
              </div>
              <div className="pt-4 border-t border-border">
                <p className="text-xs text-text-muted mb-2 font-semibold uppercase">Feedback Pembimbing</p>
                {journal.feedback ? (
                  <p className="text-sm text-navy font-medium italic">&quot;{journal.feedback}&quot;</p>
                ) : (
                  <p className="text-sm text-text-muted italic">Tidak ada feedback.</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4 p-5 border border-border rounded-xl bg-white shadow-sm">
              <p className="text-xs text-text-muted font-semibold uppercase">Foto Dokumentasi</p>
              {journal.attachments && journal.attachments.length > 0 ? (
                <div className="space-y-3">
                  {journal.attachments.map((attachment) => (
                    <div key={attachment.id} className="relative rounded-lg overflow-hidden border border-border group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img 
                        src={attachment.file_path} 
                        alt={attachment.file_name} 
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-lg border border-dashed border-border text-slate-400">
                  <FileText size={32} className="mb-2 opacity-50" />
                  <span className="text-xs font-medium text-center">Tanpa Foto Dokumentasi</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
