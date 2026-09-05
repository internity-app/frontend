"use client";

import React from "react";
import { ClipboardCheck, User, FileText, RefreshCw } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";


import { InternshipPlacement, DailyReport, Attendance } from "@/types";
import { useDailyReportsQuery, useWeeklyApprovalDetailQuery } from "@/hooks/queries/useJournalQueries";
import { useAttendancesQuery } from "@/hooks/queries/useAttendanceQueries";
import { formatDate, formatTime } from "@/lib/utils";

interface WeeklyReportDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  approvalId: number | null;
}

const getWeekDateRange = (placement: InternshipPlacement | undefined, weekNumber: number) => {
  const startDate = placement?.start_date ?? "";
  if (!placement || !startDate) return { text: "-", start: "", end: "" };
  
  const start = new Date(startDate);
  const weekStart = new Date(start.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
  const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
  
  const formatDateStr = (d: Date) => d.toISOString().split('T')[0];
  const formatDateIndo = (d: Date) => {
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };
  
  return {
    text: formatDateIndo(weekStart) + " s/d " + formatDateIndo(weekEnd),
    start: formatDateStr(weekStart),
    end: formatDateStr(weekEnd)
  };
};

export default function WeeklyReportDetailModal({
  isOpen,
  onClose,
  approvalId,
}: WeeklyReportDetailModalProps) {
  const { data: fetchedApproval, isLoading: isLoadingApproval } = useWeeklyApprovalDetailQuery(
    approvalId,
    isOpen && Boolean(approvalId)
  );

  const report = fetchedApproval || null;
  const placement = report?.internship_placement;
  const dateRange = report ? getWeekDateRange(placement, report.week_number) : { start: "", end: "", text: "-" };

  const { data: reportsData, isLoading: isLoadingReports } = useDailyReportsQuery(
    { start_date: dateRange.start, end_date: dateRange.end, per_page: 50 }
  );

  const { data: attendancesData, isLoading: isLoadingAttendances } = useAttendancesQuery(
    { start_date: dateRange.start, end_date: dateRange.end, per_page: 50 },
    isOpen && Boolean(report) && Boolean(dateRange.start)
  );

  const reports = reportsData?.data || [];
  const attendances = attendancesData?.data || [];
  const loading = isLoadingReports || isLoadingAttendances;

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detail Jurnal Mingguan"
      size="4xl"
      className="flex flex-col max-h-[85vh] p-0"
    >
      {isLoadingApproval && !report ? (
        <div className="flex flex-col items-center justify-center p-16 space-y-3">
          <RefreshCw size={28} className="text-teal animate-spin" />
          <p className="text-xs text-text-muted">Memuat detail persetujuan mingguan...</p>
        </div>
      ) : !report ? (
        <div className="text-center py-12 text-text-muted text-sm">
          Data laporan mingguan tidak ditemukan.
        </div>
      ) : (
      <div className="flex flex-col h-full max-h-[calc(85vh-4rem)]">
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          <div className="p-4 border border-border rounded-lg bg-bg flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-info/10 text-info">
                <User size={22} />
              </div>
              <div>
                <h3 className="font-bold text-navy text-base">{placement?.student?.full_name ?? "-"}</h3>
                <p className="text-xs text-text-muted font-mono">
                  {placement?.student?.student_number ?? "-"} | {placement?.student?.class?.name ?? "-"}
                </p>
              </div>
            </div>
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider text-right">Minggu Ke</span>
              <span className="block text-2xl font-extrabold text-navy text-right">{report.week_number}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Rentang Tanggal</span>
              <span className="block text-sm font-semibold text-navy">{dateRange.text}</span>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col py-16 justify-center items-center gap-2 text-text-muted text-sm">
              <RefreshCw size={24} className="animate-spin text-text-muted" />
              <span>Memuat laporan harian minggu ini...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-bold text-navy border-b pb-2 flex items-center gap-1.5">
                  <FileText size={18} className="text-text-muted" />
                  Jurnal Aktivitas Harian
                </h4>
                <div className="space-y-3.5 max-h-96 overflow-y-auto pr-1">
                  {reports.length === 0 ? (
                    <p className="text-xs text-text-muted italic py-6">Tidak ada laporan jurnal untuk minggu ini.</p>
                  ) : (
                    reports.map((rep: DailyReport) => (
                      <div key={rep.id} className="p-3 border rounded bg-white shadow-sm space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-navy font-mono">{rep.report_date}</span>
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold border ${
                            rep.report_status === "Approved" ? "bg-teal/10 text-teal" : "bg-amber/10 text-amber"
                          }`}>
                            {rep.report_status}
                          </span>
                        </div>
                        <p className="text-xs text-navy leading-relaxed font-medium">{rep.work_description}</p>
                        {(rep.tools || rep.skills) && (
                          <div className="text-xs text-text-muted">
                            <b>Tools:</b> {rep.tools || "-"} | <b>Skill:</b> {rep.skills || "-"}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-navy border-b pb-2 flex items-center gap-1.5">
                  <ClipboardCheck size={18} className="text-text-muted" />
                  Daftar Kehadiran Harian
                </h4>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {attendances.length === 0 ? (
                    <p className="text-xs text-text-muted italic py-6">Tidak ada catatan kehadiran minggu ini.</p>
                  ) : (
                    attendances.map((att: Attendance) => (
                      <div key={att.id} className="p-3 border rounded bg-white shadow-sm flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <span className="font-bold text-navy font-mono text-xs block">{formatDate(att.check_in_at)}</span>
                            <span className="text-xs text-text-muted font-mono block">
                              In: {formatTime(att.check_in_at)} | Out: {formatTime(att.check_out_at)}
                            </span>
                          </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-bold border ${
                              att.attendance_status === "Present" ? "bg-success/10 text-success border-success/20" : "bg-danger/10 text-danger border-danger/20"
                            }`}>
                            {att.attendance_status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end px-5 py-4 border-t border-border bg-bg gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    )}
  </Modal>
);
}



