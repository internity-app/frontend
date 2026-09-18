"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { WeeklySignModal } from "../_components/WeeklySignModal";
import { useAuthStore } from "@/stores/useAuthStore";
import { useWeeklyApprovalDetailQuery, useDailyReportsQuery } from "@/hooks/queries/useJournalQueries";
import { useAttendancesQuery } from "@/hooks/queries/useAttendanceQueries";
import { getStorageUrl, formatDate, formatTime } from "@/lib/utils";
import { DailyReport, AttendanceRecord } from "@/types";
import {
  Calendar,
  User,
  Building2,
  FileText,
  ClipboardCheck,
  CheckCircle2,
  Clock,
  XCircle,
  PenTool,
  Loader2,
  AlertCircle,
  FileCheck,
  ShieldAlert,
} from "lucide-react";

export default function WeeklyReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id ? String(params.id) : null;

  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("weekly-approvals:read");
  const canValidate = hasPermission("weekly-approvals:approve");
  const isSchool = hasRoleType("school");
  const isCompany = hasRoleType("company");

  const [signModalOpen, setSignModalOpen] = useState(false);

  // Fetch Weekly Approval Detail
  const { data: approval, isLoading, error } = useWeeklyApprovalDetailQuery(id, Boolean(id));

  const placement = approval?.internship_placement;
  const student = placement?.student;
  const company = placement?.company;
  const branch = placement?.company_branch;

  // Calculate week date range
  const dateRange = React.useMemo(() => {
    const startDate = placement?.start_date;
    const weekNumber = approval?.week_number || 1;
    if (!startDate) return { text: "-", start: "", end: "" };

    const start = new Date(startDate);
    const weekStart = new Date(start.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);

    const formatDateStr = (d: Date) => d.toISOString().split("T")[0];
    const formatIndo = (d: Date) =>
      d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

    return {
      text: `${formatIndo(weekStart)} s/d ${formatIndo(weekEnd)}`,
      start: formatDateStr(weekStart),
      end: formatDateStr(weekEnd),
    };
  }, [placement?.start_date, approval?.week_number]);

  // Fetch Daily Reports for this specific week
  const { data: dailyReportsData, isLoading: isLoadingReports } = useDailyReportsQuery(
    {
      student_id: student?.id,
      start_date: dateRange.start || undefined,
      end_date: dateRange.end || undefined,
      per_page: 50,
    },
    Boolean(approval && dateRange.start)
  );

  // Fetch Attendance records for this specific week
  const { data: attendancesData, isLoading: isLoadingAttendances } = useAttendancesQuery(
    {
      student_id: student?.id,
      start_date: dateRange.start || undefined,
      end_date: dateRange.end || undefined,
      per_page: 50,
    },
    Boolean(approval && dateRange.start)
  );

  const dailyReports: DailyReport[] = dailyReportsData?.data || [];
  const attendances: AttendanceRecord[] = attendancesData?.data || [];

  const canSignThisApproval =
    canValidate &&
    approval &&
    ((isSchool && approval.school_status !== "Approved") ||
      (isCompany && approval.company_status !== "Approved") ||
      (!isSchool && !isCompany && (approval.school_status !== "Approved" || approval.company_status !== "Approved")));

  const getStatusBadge = (status?: string) => {
    if (status === "Approved" || status === "approved") {
      return (
        <Badge variant="success">
          <CheckCircle2 size={12} className="mr-1 inline" /> Disetujui
        </Badge>
      );
    }
    if (status === "Rejected" || status === "rejected") {
      return (
        <Badge variant="danger">
          <XCircle size={12} className="mr-1 inline" /> Ditolak
        </Badge>
      );
    }
    return (
      <Badge variant="warning">
        <Clock size={12} className="mr-1 inline" /> Menunggu Persetujuan
      </Badge>
    );
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title={
            approval
              ? `Detail Laporan Mingguan — Minggu Ke-${approval.week_number}`
              : "Detail Laporan Mingguan"
          }
          subtitle="Rincian aktivitas jurnal harian, rekap presensi mingguan, dan pengesahan digital."
          backUrl="/dashboard/general/weekly-reports"
          icon={Calendar}
          action={
            canSignThisApproval ? (
              <Button
                variant="solid"
                size="sm"
                onClick={() => setSignModalOpen(true)}
                className="flex items-center gap-1.5"
              >
                <PenTool size={14} />
                <span>Sahkan & Beri Paraf</span>
              </Button>
            ) : undefined
          }
        />

        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-white border border-border rounded-lg shadow-sm">
            <Loader2 size={32} className="text-primary animate-spin" />
            <p className="text-sm text-text-muted">Memuat detail laporan mingguan...</p>
          </div>
        ) : error || !approval ? (
          <div className="p-8 text-center bg-white border border-border rounded-lg shadow-sm space-y-4">
            <AlertCircle size={40} className="text-danger mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-navy">Data Tidak Ditemukan</h3>
              <p className="text-sm text-text-muted">
                Data laporan mingguan tidak ditemukan atau Anda tidak memiliki hak akses untuk melihatnya.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => router.push("/dashboard/general/weekly-reports")}>
              Kembali ke Daftar Laporan
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Student & Placement Overview Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white border border-border p-4 md:p-6 rounded-lg shadow-sm">
              <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 md:col-span-2">
                <div className="p-3 rounded-full bg-primary/10 text-primary shrink-0">
                  <User size={24} className="sm:w-6 sm:h-6" />
                </div>
                <div className="space-y-2 w-full">
                  <h3 className="font-bold text-navy text-base sm:text-lg leading-tight break-words">
                    {student?.full_name ?? "-"}
                  </h3>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-x-3 text-xs text-text-muted font-mono">
                    <span>NIS: {student?.student_number ?? "-"}</span>
                    <span className="hidden sm:inline">•</span>
                    <span>{student?.class?.name ?? "-"}</span>
                    {student?.class?.major?.name && (
                      <>
                        <span className="hidden sm:inline">•</span>
                        <span>{student.class.major.name}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-start sm:items-center gap-2 pt-1 text-xs text-text-muted">
                    <Building2 size={14} className="text-primary shrink-0 mt-0.5 sm:mt-0" />
                    <span className="font-semibold text-navy break-words">{company?.name ?? "-"}</span>
                    {branch?.name && <span className="break-words">({branch.name})</span>}
                  </div>
                </div>
              </div>

              <div className="border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider block">
                    Minggu Pelaksanaan
                  </span>
                  <div className="text-xl sm:text-2xl font-extrabold text-navy font-mono">
                    Minggu Ke-{approval.week_number}
                  </div>
                  <div className="text-xs text-text-muted font-mono">{dateRange.text}</div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-text-muted">Status:</span>
                  {approval.school_status === "Approved" && approval.company_status === "Approved" ? (
                    <Badge variant="success">Lengkap Disetujui</Badge>
                  ) : approval.school_status === "Rejected" || approval.company_status === "Rejected" ? (
                    <Badge variant="danger">Perlu Revisi / Ditolak</Badge>
                  ) : (
                    <Badge variant="warning">Proses Pengesahan</Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Daily Activities & Attendance Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column: Daily Reports */}
              <div className="bg-white border border-border rounded-lg shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <FileText size={18} className="text-primary" />
                    <h4 className="font-bold text-navy text-sm md:text-base">
                      Jurnal Aktivitas Harian
                    </h4>
                  </div>
                  <span className="text-xs text-text-muted font-mono">
                    {dailyReports.length} Catatan
                  </span>
                </div>

                {isLoadingReports ? (
                  <div className="flex flex-col py-12 justify-center items-center gap-2 text-text-muted text-xs">
                    <Loader2 size={20} className="animate-spin text-primary" />
                    <span>Memuat laporan harian...</span>
                  </div>
                ) : dailyReports.length === 0 ? (
                  <div className="text-center py-12 text-text-muted text-xs italic">
                    Belum ada entri jurnal harian yang dicatat pada minggu ini.
                  </div>
                ) : (
                  <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-1">
                    {dailyReports.map((rep: DailyReport) => (
                      <div
                        key={rep.id}
                        className="p-3.5 border border-border rounded-lg bg-bg/40 space-y-2 hover:bg-bg/80 transition"
                      >
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-navy font-mono">
                            {formatDate(rep.report_date)}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold border ${
                              rep.report_status === "Approved"
                                ? "bg-success/10 text-success border-success/20"
                                : rep.report_status === "Rejected"
                                ? "bg-danger/10 text-danger border-danger/20"
                                : rep.report_status === "Revision"
                                ? "bg-warning/10 text-warning border-warning/20"
                                : "bg-warning/10 text-warning border-warning/20"
                            }`}
                          >
                            {rep.report_status}
                          </span>
                        </div>

                        <p className="text-xs text-navy leading-relaxed font-medium">
                          {rep.work_description}
                        </p>

                        {(rep.tools || rep.skills) && (
                          <div className="text-xs text-text-muted pt-1 border-t border-border/50 flex flex-wrap gap-x-3 gap-y-1">
                            {rep.tools && (
                              <span>
                                <b>Alat:</b> {rep.tools}
                              </span>
                            )}
                            {rep.skills && (
                              <span>
                                <b>Keahlian:</b> {rep.skills}
                              </span>
                            )}
                          </div>
                        )}

                        {(rep.obstacles || rep.solutions) && (
                          <div className="text-xs text-text-muted bg-warning/5 p-2 rounded border border-warning/10 space-y-0.5">
                            {rep.obstacles && (
                              <div>
                                <span className="font-semibold text-warning">Kendala:</span>{" "}
                                {rep.obstacles}
                              </div>
                            )}
                            {rep.solutions && (
                              <div>
                                <span className="font-semibold text-success">Solusi:</span>{" "}
                                {rep.solutions}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Attendance Records */}
              <div className="bg-white border border-border rounded-lg shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck size={18} className="text-primary" />
                    <h4 className="font-bold text-navy text-sm md:text-base">
                      Rekap Kehadiran Harian
                    </h4>
                  </div>
                  <span className="text-xs text-text-muted font-mono">
                    {attendances.length} Hari Presensi
                  </span>
                </div>

                {isLoadingAttendances ? (
                  <div className="flex flex-col py-12 justify-center items-center gap-2 text-text-muted text-xs">
                    <Loader2 size={20} className="animate-spin text-primary" />
                    <span>Memuat riwayat kehadiran...</span>
                  </div>
                ) : attendances.length === 0 ? (
                  <div className="text-center py-12 text-text-muted text-xs italic">
                    Belum ada catatan kehadiran pada minggu ini.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                    {attendances.map((att: AttendanceRecord) => (
                      <div
                        key={att.id}
                        className="p-3 border border-border rounded-lg bg-bg/40 flex items-center justify-between gap-4 hover:bg-bg/80 transition"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-navy font-mono text-xs block">
                            {formatDate(att.check_in_at || att.created_at)}
                          </span>
                          <span className="text-xs text-text-muted font-mono block">
                            Masuk: {formatTime(att.check_in_at) || "-"} | Pulang:{" "}
                            {formatTime(att.check_out_at) || "-"}
                          </span>
                        </div>

                        <div className="shrink-0">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold border ${
                              att.attendance_status === "Present"
                                ? "bg-success/10 text-success border-success/20"
                                : att.attendance_status === "Sick" || att.attendance_status === "Permission"
                                ? "bg-info/10 text-info border-info/20"
                                : "bg-danger/10 text-danger border-danger/20"
                            }`}
                          >
                            {att.attendance_status === "Present"
                              ? "Hadir"
                              : att.attendance_status === "Sick"
                              ? "Sakit"
                              : att.attendance_status === "Permission"
                              ? "Izin"
                              : att.attendance_status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Section: Digital Signatures & Validation Status */}
            <div className="bg-white border border-border rounded-lg shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <FileCheck size={20} className="text-primary" />
                <h4 className="font-bold text-navy text-base">
                  Status Pengesahan & Paraf Digital
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* School Approval Card */}
                <div className="p-5 border border-border rounded-lg bg-bg/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy uppercase tracking-wider">
                      Pembimbing Sekolah
                    </span>
                    {getStatusBadge(approval.school_status)}
                  </div>

                  <div className="min-h-[120px] flex flex-col items-center justify-center p-3 border border-dashed border-border rounded bg-white">
                    {approval.school_signature?.file_path ? (
                      <div className="space-y-1 text-center">
                        <div className="relative h-20 w-48 mx-auto">
                          <Image
                            src={getStorageUrl(approval.school_signature.file_path)}
                            alt="Paraf Pembimbing Sekolah"
                            fill
                            className="object-contain"
                            unoptimized
                          />
                        </div>
                        <span className="text-[11px] text-text-muted font-mono block">
                          Tanda Tangan Terverifikasi
                        </span>
                      </div>
                    ) : approval.school_status === "Approved" ? (
                      <div className="flex flex-col items-center justify-center text-success space-y-1">
                        <CheckCircle2 size={24} />
                        <span className="text-xs font-semibold">Telah Disahkan</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-text-muted space-y-1">
                        <ShieldAlert size={20} className="text-text-muted/60" />
                        <span className="text-xs italic">Belum ada paraf pembimbing sekolah</span>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-text-muted font-mono flex justify-between">
                    <span>Waktu Pengesahan:</span>
                    <span className="font-semibold text-navy">
                      {approval.school_status === "Approved" && approval.approved_at
                        ? formatDate(approval.approved_at)
                        : "-"}
                    </span>
                  </div>
                </div>

                {/* Company Approval Card */}
                <div className="p-5 border border-border rounded-lg bg-bg/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy uppercase tracking-wider">
                      Pembimbing Industri (DUDI)
                    </span>
                    {getStatusBadge(approval.company_status)}
                  </div>

                  <div className="min-h-[120px] flex flex-col items-center justify-center p-3 border border-dashed border-border rounded bg-white">
                    {approval.company_signature?.file_path ? (
                      <div className="space-y-1 text-center">
                        <div className="relative h-20 w-48 mx-auto">
                          <Image
                            src={getStorageUrl(approval.company_signature.file_path)}
                            alt="Paraf Pembimbing Industri"
                            fill
                            className="object-contain"
                            unoptimized
                          />
                        </div>
                        <span className="text-[11px] text-text-muted font-mono block">
                          Tanda Tangan Terverifikasi
                        </span>
                      </div>
                    ) : approval.company_status === "Approved" ? (
                      <div className="flex flex-col items-center justify-center text-success space-y-1">
                        <CheckCircle2 size={24} />
                        <span className="text-xs font-semibold">Telah Disahkan</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-text-muted space-y-1">
                        <ShieldAlert size={20} className="text-text-muted/60" />
                        <span className="text-xs italic">Belum ada paraf pembimbing industri</span>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-text-muted font-mono flex justify-between">
                    <span>Waktu Pengesahan:</span>
                    <span className="font-semibold text-navy">
                      {approval.company_status === "Approved" && approval.approved_at
                        ? formatDate(approval.approved_at)
                        : "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Paraf Digital */}
        {approval && (
          <WeeklySignModal
            isOpen={signModalOpen}
            onClose={() => setSignModalOpen(false)}
            selectedApproval={approval}
          />
        )}
      </div>
    </PermissionGate>
  );
}
