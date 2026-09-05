"use client";

import React from "react";
import { ClipboardCheck, User, FileText, RefreshCw } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useAuthStore } from "@/stores/useAuthStore";

import { WeeklyApproval, InternshipPlacement, DailyReport, Attendance } from "@/types";
import { useMonitoringDailyReportsQuery, useMonitoringAttendancesQuery } from "@/hooks/queries/useMonitoringQueries";
import { useWeeklyApprovalDetailQuery } from "@/hooks/queries/useJournalQueries";
import { formatDate, formatTime } from "@/lib/utils";

interface WeeklyDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  approvalId: number | null;
  getWeekDateRange: (placement: InternshipPlacement | undefined, weekNumber: number) => { text: string; start: string; end: string };
  canValidate: boolean;
  handleOpenVerify: (app: WeeklyApproval) => void;
}

export function WeeklyDetailModal({
  isOpen,
  onClose,
  approvalId,
  getWeekDateRange,
  canValidate,
  handleOpenVerify
}: WeeklyDetailModalProps) {
  const { hasRoleType } = useAuthStore();
  const isSchool = hasRoleType("school");
  const isCompany = hasRoleType("company");

  const { data: selectedApproval, isLoading: isLoadingApproval } = useWeeklyApprovalDetailQuery(
    approvalId,
    isOpen && Boolean(approvalId)
  );
  const placement = selectedApproval?.internship_placement;
  const dateRange = selectedApproval ? getWeekDateRange(placement, selectedApproval.week_number) : { start: "", end: "", text: "-" };
  const studentId = placement?.student?.id;

  const { data: reportsData, isLoading: isLoadingReports } = useMonitoringDailyReportsQuery(
    { student_id: studentId, start_date: dateRange.start, end_date: dateRange.end, per_page: 10 },
    isOpen && Boolean(selectedApproval) && Boolean(studentId) && Boolean(dateRange.start)
  );

  const { data: attendancesData, isLoading: isLoadingAttendances } = useMonitoringAttendancesQuery(
    { student_id: studentId, start_date: dateRange.start, end_date: dateRange.end, per_page: 10 },
    isOpen && Boolean(selectedApproval) && Boolean(studentId) && Boolean(dateRange.start)
  );

  const reports = Array.isArray(reportsData?.data) ? reportsData.data : (Array.isArray(reportsData) ? reportsData : []);
  const attendances = Array.isArray(attendancesData?.data) ? attendancesData.data : (Array.isArray(attendancesData) ? attendancesData : []);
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
      {isLoadingApproval && !selectedApproval ? (
        <div className="flex flex-col items-center justify-center p-16 space-y-3">
          <RefreshCw size={28} className="text-teal animate-spin" />
          <p className="text-xs text-text-muted">Memuat data jurnal mingguan...</p>
        </div>
      ) : !selectedApproval ? (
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
              <span className="block text-2xl font-extrabold text-navy text-right">{selectedApproval.week_number}</span>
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
          {canValidate && selectedApproval && ((isSchool && selectedApproval.school_status !== "Approved") || (isCompany && selectedApproval.company_status !== "Approved") || (!isSchool && !isCompany && selectedApproval.company_status !== "Approved")) && (
            <Button
              variant="solid"
              size="sm"
              onClick={() => {
                onClose();
                handleOpenVerify(selectedApproval);
              }}
              className="flex items-center gap-1.5"
            >
              <ClipboardCheck size={14} />
              Validasi Sekarang
            </Button>
          )}
        </div>
      </div>
      )}
    </Modal>
  );
}
