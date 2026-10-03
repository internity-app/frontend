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
import { useWeeklyApprovalDetailQuery } from "@/hooks/queries/student/weeklyApprovalsQueries";
import { getStorageUrl, formatDate } from "@/lib/utils";
import {
  Calendar,
  User,
  Building2,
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

  // Fetch Daily Reports & Attendances dihapus karena backend API /v1/student/weekly-approvals/1
  // tidak memberikan data tersebut (fokus ke persetujuan mingguan saja).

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
          backUrl="/dashboard/student/weekly-approvals"
          icon={Calendar}
          action={
            canSignThisApproval ? (
              <Button
                variant="teal-internity"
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
          <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-white border border-slate-200 rounded-lg shadow-sm">
            <Loader2 size={32} className="text-teal-internity animate-spin" />
            <p className="text-sm text-slate-500">Memuat detail laporan mingguan...</p>
          </div>
        ) : error || !approval ? (
          <div className="p-8 text-center bg-white border border-slate-200 rounded-lg shadow-sm space-y-4">
            <AlertCircle size={40} className="text-red-600 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-navy-internity">Data Tidak Ditemukan</h3>
              <p className="text-sm text-slate-500">
                Data laporan mingguan tidak ditemukan atau Anda tidak memiliki hak akses untuk melihatnya.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => router.push("/dashboard/student/weekly-approvals")}>
              Kembali ke Daftar Laporan
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Student & Placement Overview Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white border border-slate-200 p-4 md:p-6 rounded-lg shadow-sm">
              <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 md:col-span-2">
                <div className="p-3 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
                  <User size={24} className="sm:w-6 sm:h-6" />
                </div>
                <div className="space-y-2 w-full">
                  <h3 className="font-bold text-navy-internity text-base sm:text-lg leading-tight wrap-break-words">
                    {student?.full_name ?? "-"}
                  </h3>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-x-3 text-xs text-slate-500 font-mono">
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
                  <div className="flex items-start sm:items-center gap-2 pt-1 text-xs text-slate-500">
                    <Building2 size={14} className="text-teal-internity shrink-0 mt-0.5 sm:mt-0" />
                    <span className="font-semibold text-navy-internity wrap-break-words">{company?.name ?? "-"}</span>
                    {branch?.name && <span className="wrap-break-words">({branch.name})</span>}
                  </div>
                </div>
              </div>

              <div className="border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider block">
                    Minggu Pelaksanaan
                  </span>
                  <div className="text-xl sm:text-2xl font-extrabold text-navy-internity font-mono">
                    Minggu Ke-{approval.week_number}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">{dateRange.text}</div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-slate-500">Status:</span>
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

            {/* Bottom Section: Digital Signatures & Validation Status */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <FileCheck size={20} className="text-teal-internity" />
                <h4 className="font-bold text-navy-internity text-base">
                  Status Pengesahan & Paraf Digital
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* School Approval Card */}
                <div className="p-5 border border-slate-200 rounded-lg bg-slate-50/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-internity uppercase tracking-wider">
                      Pembimbing Sekolah
                    </span>
                    {getStatusBadge(approval.school_status)}
                  </div>

                  <div className="min-h-30 flex flex-col items-center justify-center p-3 border border-dashed border-slate-200 rounded bg-white">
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
                        <span className="text-[11px] text-slate-500 font-mono block">
                          Tanda Tangan Terverifikasi
                        </span>
                      </div>
                    ) : approval.school_status === "Approved" ? (
                      <div className="flex flex-col items-center justify-center text-emerald-500 space-y-1">
                        <CheckCircle2 size={24} />
                        <span className="text-xs font-semibold">Telah Disahkan</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-500 space-y-1">
                        <ShieldAlert size={20} className="text-slate-500/60" />
                        <span className="text-xs italic">Belum ada paraf pembimbing sekolah</span>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 font-mono flex justify-between">
                    <span>Waktu Pengesahan:</span>
                    <span className="font-semibold text-navy-internity">
                      {approval.school_status === "Approved" && approval.approved_at
                        ? formatDate(approval.approved_at)
                        : "-"}
                    </span>
                  </div>
                </div>

                {/* Company Approval Card */}
                <div className="p-5 border border-slate-200 rounded-lg bg-slate-50/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-internity uppercase tracking-wider">
                      Pembimbing Industri (DUDI)
                    </span>
                    {getStatusBadge(approval.company_status)}
                  </div>

                  <div className="min-h-30 flex flex-col items-center justify-center p-3 border border-dashed border-slate-200 rounded bg-white">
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
                        <span className="text-[11px] text-slate-500 font-mono block">
                          Tanda Tangan Terverifikasi
                        </span>
                      </div>
                    ) : approval.company_status === "Approved" ? (
                      <div className="flex flex-col items-center justify-center text-emerald-500 space-y-1">
                        <CheckCircle2 size={24} />
                        <span className="text-xs font-semibold">Telah Disahkan</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-500 space-y-1">
                        <ShieldAlert size={20} className="text-slate-500/60" />
                        <span className="text-xs italic">Belum ada paraf pembimbing industri</span>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 font-mono flex justify-between">
                    <span>Waktu Pengesahan:</span>
                    <span className="font-semibold text-navy-internity">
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
