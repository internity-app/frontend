"use client";

import React, { useState, useEffect } from "react";
import { X, Calendar, ClipboardCheck, Clock, CheckCircle2, User, AlertCircle, FileText, MapPin, RefreshCw } from "lucide-react";
import Button from "@/components/ui/Button";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import { WeeklyApproval, InternshipPlacement, DailyReport, Attendance } from "@/types";

interface WeeklyDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedApproval: WeeklyApproval | null;
  getWeekDateRange: (placement: InternshipPlacement | undefined, weekNumber: number) => { text: string; start: string; end: string };
  getStatusBadge: (status: string) => React.ReactNode;
  canValidate: boolean;
  handleOpenVerify: (app: WeeklyApproval) => void;
}

export function WeeklyDetailModal({
  isOpen,
  onClose,
  selectedApproval,
  getWeekDateRange,
  getStatusBadge,
  canValidate,
  handleOpenVerify
}: WeeklyDetailModalProps) {
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedApproval && isOpen) {
      fetchWeeklyLogs();
    }
  }, [selectedApproval, isOpen]);

  const fetchWeeklyLogs = async () => {
    if (!selectedApproval) return;
    try {
      setLoading(true);
      const dateRange = getWeekDateRange(selectedApproval.placement, selectedApproval.week_number);
      const studentId = selectedApproval.placement?.student?.id;

      if (!studentId || !dateRange.start || !dateRange.end) return;

      // Fetch daily reports and attendances within the date range
      const [reportsRes, attendancesRes] = await Promise.all([
        api.get("/v1/student/daily-reports", {
          params: { student_id: studentId, start_date: dateRange.start, end_date: dateRange.end, per_page: 10 },
        }),
        api.get("/v1/student/attendance", {
          params: { student_id: studentId, start_date: dateRange.start, end_date: dateRange.end, per_page: 10 },
        }),
      ]);

      setReports(reportsRes.data?.data || reportsRes.data || []);
      setAttendances(attendancesRes.data?.data || attendancesRes.data || []);
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat memuat detail jurnal/kehadiran mingguan.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !selectedApproval) return null;

  const dateRange = getWeekDateRange(selectedApproval.placement, selectedApproval.week_number);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50 shrink-0">
          <h2 className="text-base font-bold text-zinc-950">Detail Jurnal Mingguan</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Info Card */}
          <div className="p-4 border border-zinc-200 rounded-lg bg-zinc-50 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-blue-100 text-blue-600">
                <User size={22} />
              </div>
              <div>
                <h3 className="font-bold text-zinc-900 text-base">{selectedApproval.placement?.student?.user?.full_name || selectedApproval.placement?.student?.full_name || "-"}</h3>
                <p className="text-xs text-zinc-500 font-mono">
                  {selectedApproval.placement?.student?.student_number || selectedApproval.placement?.student?.nis || "-"} | {selectedApproval.placement?.student?.class?.name || "-"}
                </p>
              </div>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider text-right">Minggu Ke</span>
              <span className="block text-2xl font-extrabold text-zinc-950 text-right">{selectedApproval.week_number}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Rentang Tanggal</span>
              <span className="block text-sm font-semibold text-zinc-800">{dateRange.text}</span>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col py-16 justify-center items-center gap-2 text-zinc-400 text-sm">
              <RefreshCw size={24} className="animate-spin text-zinc-500" />
              <span>Memuat laporan harian minggu ini...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Daily Reports list */}
              <div className="space-y-4">
                <h4 className="font-bold text-zinc-900 border-b pb-2 flex items-center gap-1.5">
                  <FileText size={18} className="text-zinc-500" />
                  Jurnal Aktivitas Harian
                </h4>
                <div className="space-y-3.5 max-h-96 overflow-y-auto pr-1">
                  {reports.length === 0 ? (
                    <p className="text-xs text-zinc-400 italic py-6">Tidak ada laporan jurnal untuk minggu ini.</p>
                  ) : (
                    reports.map((rep: DailyReport) => (
                      <div key={rep.id} className="p-3 border rounded bg-white shadow-sm space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-zinc-800 font-mono">{rep.report_date}</span>
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                            rep.status === "Approved" || rep.report_status === "Approved" ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-blue-50 text-blue-700 border-blue-100"
                          }`}>
                            {rep.status || rep.report_status}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-700 leading-relaxed font-medium">{rep.work_description}</p>
                        {rep.tools && (
                          <div className="text-[10px] text-zinc-500">
                            <b>Tools:</b> {rep.tools} | <b>Skill:</b> {rep.skill_learned || "-"}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Attendance list */}
              <div className="space-y-4">
                <h4 className="font-bold text-zinc-900 border-b pb-2 flex items-center gap-1.5">
                  <ClipboardCheck size={18} className="text-zinc-500" />
                  Daftar Kehadiran Harian
                </h4>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {attendances.length === 0 ? (
                    <p className="text-xs text-zinc-400 italic py-6">Tidak ada catatan kehadiran minggu ini.</p>
                  ) : (
                    attendances.map((att: Attendance) => (
                      <div key={att.id} className="p-3 border rounded bg-white shadow-sm flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <span className="font-bold text-zinc-800 font-mono text-xs block">{att.check_in_at ? att.check_in_at.split("T")[0] : "-"}</span>
                          <span className="text-[10px] text-zinc-500 font-mono block">
                            In: {att.check_in_at ? new Date(att.check_in_at).toLocaleTimeString("id-ID") : "-"} | Out: {att.check_out_at ? new Date(att.check_out_at).toLocaleTimeString("id-ID") : "-"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold border ${
                            att.attendance_status === "Present" ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-red-50 text-red-700 border-red-100"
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
        <div className="flex items-center justify-end px-5 py-4 border-t border-zinc-100 bg-zinc-50 gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
          {canValidate && (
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
    </div>
  );
}
