"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { WeeklyApproval, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Eye, PenTool, CheckCircle2, Clock, XCircle, Info, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";

interface WeeklyReportsTableComponentProps {
  approvals: WeeklyApproval[];
  isLoading?: boolean;
  canValidate: boolean;
  currentPage: number;
  perPage: number;
  onSign: (approval: WeeklyApproval) => void;
  error?: AxiosError<ApiErrorResponse> | Error | null;
}

export function WeeklyReportsTableComponent({
  approvals,
  isLoading = false,
  canValidate,
  currentPage,
  perPage,
  onSign,
  error,
}: WeeklyReportsTableComponentProps) {
  const router = useRouter();
  const { hasRoleType } = useAuthStore();
  const isStudent = hasRoleType("student");
  const isSchool = hasRoleType("school");
  const isCompany = hasRoleType("company");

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
        <Clock size={12} className="mr-1 inline" /> Menunggu
      </Badge>
    );
  };

  const getWeekDateRange = (startDate?: string | null, weekNumber: number = 1) => {
    if (!startDate) return "-";
    const start = new Date(startDate);
    const weekStart = new Date(start.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
    const formatIndo = (d: Date) =>
      d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    return `${formatIndo(weekStart)} - ${formatIndo(weekEnd)}`;
  };

  const colSpanCount = isStudent ? 6 : 8;

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          {!isStudent && <TableHead className="w-auto">Siswa & Kelas</TableHead>}
          {!isStudent && <TableHead className="w-auto">Instansi / Perusahaan</TableHead>}
          <TableHead className="text-center w-24">Minggu</TableHead>
          <TableHead className="w-auto">Rentang Tanggal</TableHead>
          <TableHead className="w-auto">Status Sekolah</TableHead>
          <TableHead className="w-auto">Status Industri</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="text-center py-8 text-red-600 text-xs font-medium">
              {"response" in error && (error as AxiosError<ApiErrorResponse>).response?.data?.message
                ? (error as AxiosError<ApiErrorResponse>).response?.data?.message
                : error.message || "Gagal memuat data laporan mingguan."}
            </TableCell>
          </TableRow>
        ) : isLoading ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="h-36 text-center">
              <div className="flex flex-col items-center justify-center text-slate-500 space-y-2">
                <Loader2 className="h-6 w-6 animate-spin text-teal-internity" />
                <span className="text-xs">Memuat data laporan mingguan...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : approvals.length === 0 ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="py-16 text-center text-slate-500 italic text-sm font-medium">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-slate-500/60" />
                <span>Belum ada data laporan mingguan yang tersedia.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          approvals.map((app: WeeklyApproval, index: number) => {
            const placement = app.internship_placement;
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const studentName = placement?.student?.full_name ?? "Siswa";
            const studentNis = placement?.student?.student_number ?? "-";
            const classNameStr = placement?.student?.class?.name ?? "-";
            const majorNameStr = placement?.student?.class?.major?.name;
            const companyName = placement?.company?.name ?? "-";
            const branchName = placement?.company_branch?.name ?? "Pusat";
            const dateRangeText = getWeekDateRange(placement?.start_date, app.week_number);

            const canSignThisRow =
              canValidate &&
              ((isSchool && app.school_status !== "Approved") ||
                (isCompany && app.company_status !== "Approved") ||
                (!isSchool && !isCompany && (app.school_status !== "Approved" || app.company_status !== "Approved")));

            return (
              <TableRow key={app.id}>
                <TableCell className="text-center font-mono font-medium text-slate-500 text-sm">
                  {rowNumber}
                </TableCell>

                {!isStudent && (
                  <TableCell>
                    <div className="min-w-0 space-y-0.5">
                      <span className="font-bold text-navy-internity block truncate max-w-52 text-sm">
                        {studentName}
                      </span>
                      <span className="text-xs text-slate-500 block font-mono">
                        NIS: {studentNis}
                      </span>
                      {classNameStr && classNameStr !== "-" && (
                        <span className="text-xs text-slate-500 block">
                          Kelas: {classNameStr}
                        </span>
                      )}
                      {majorNameStr && majorNameStr !== "-" && (
                        <span className="text-xs text-slate-500 block">
                          Jurusan: {majorNameStr}
                        </span>
                      )}
                    </div>
                  </TableCell>
                )}

                {!isStudent && (
                  <TableCell>
                    <div className="min-w-0">
                      <span className="font-bold text-navy-internity block truncate text-sm">
                        {companyName}
                      </span>
                      <span className="text-xs text-slate-500 block truncate">
                        {branchName}
                      </span>
                    </div>
                  </TableCell>
                )}

                <TableCell className="font-bold text-navy-internity text-sm text-center font-mono">
                  Minggu {app.week_number}
                </TableCell>

                <TableCell className="text-navy-internity font-medium text-xs font-mono">
                  {dateRangeText}
                </TableCell>

                <TableCell>
                  {getStatusBadge(app.school_status)}
                </TableCell>

                <TableCell>
                  {getStatusBadge(app.company_status)}
                </TableCell>

                <TableCell className="text-right w-24">
                  <div className="flex justify-end items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => router.push(`/dashboard/student/weekly-approvals/${app.id}`)}
                      title="Lihat Detail Harian & Absensi"
                    >
                      <Eye size={14} className="text-blue-700" />
                    </Button>

                    {canSignThisRow && (
                      <Button
                        variant="teal-internity"
                        size="icon-sm"
                        onClick={() => onSign(app)}
                        title="Sahkan & Beri Paraf"
                      >
                        <PenTool size={14} />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
