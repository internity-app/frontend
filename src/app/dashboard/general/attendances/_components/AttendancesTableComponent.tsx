"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { LogOut, Eye, CheckCircle2, AlertTriangle, Clock, Loader2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { AttendanceRecord, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { formatTime, formatDate } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";

interface AttendancesTableComponentProps {
  attendances: AttendanceRecord[];
  isLoading: boolean;
  canValidate: boolean;
  currentPage: number;
  perPage: number;
  onOpenVerify?: (attendance: AttendanceRecord) => void;
  onOpenForceCheckout?: (attendance: AttendanceRecord) => void;
  error?: AxiosError<ApiErrorResponse> | Error | null;
}

export function AttendancesTableComponent({
  attendances,
  isLoading,
  canValidate,
  currentPage,
  perPage,
  onOpenVerify,
  onOpenForceCheckout,
  error,
}: AttendancesTableComponentProps) {
  const router = useRouter();
  const { hasRoleType } = useAuthStore();
  const isStudent = hasRoleType("student");

  const getAttendanceStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">Belum Presensi</Badge>;
    const statusMap: Record<string, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
      Present: { label: "Hadir", variant: "success" },
      Hadir: { label: "Hadir", variant: "success" },
      Late: { label: "Terlambat", variant: "warning" },
      Terlambat: { label: "Terlambat", variant: "warning" },
      Absent: { label: "Alpa", variant: "danger" },
      Alpa: { label: "Alpa", variant: "danger" },
      Leave: { label: "Izin / Sakit", variant: "warning" },
      Compensation: { label: "Kompensasi", variant: "neutral" },
      Sick: { label: "Sakit", variant: "neutral" },
      Sakit: { label: "Sakit", variant: "neutral" },
      Permission: { label: "Izin", variant: "neutral" },
      Izin: { label: "Izin", variant: "neutral" },
      Emergency: { label: "Keperluan Mendesak", variant: "neutral" },
      HalfDay: { label: "Setengah Hari", variant: "neutral" },
      LateArrival: { label: "Datang Terlambat", variant: "neutral" },
      EarlyLeave: { label: "Pulang Cepat", variant: "neutral" },
      Dispensation: { label: "Dispensasi", variant: "neutral" },
    };

    const mapped = statusMap[status];
    return mapped ? <Badge variant={mapped.variant}>{mapped.label}</Badge> : <Badge variant="neutral">{status}</Badge>;
  };

  const getVerificationStatusBadge = (status?: string | null) => {
    if (!status) return <span className="text-xs text-text-muted font-mono">-</span>;
    if (status === "Approved") return <Badge variant="success">Disetujui</Badge>;
    if (status === "Rejected") return <Badge variant="danger">Ditolak</Badge>;
    return <Badge variant="warning">Pending</Badge>;
  };

  const colSpanCount = isStudent ? 6 : 7;

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          {!isStudent && <TableHead className="w-auto">Siswa</TableHead>}
          <TableHead className="w-auto">Tanggal</TableHead>
          <TableHead className="w-auto">Waktu (Masuk / Pulang)</TableHead>
          <TableHead className="w-auto">Status Kehadiran</TableHead>
          <TableHead className="w-auto">Status Validasi</TableHead>
          <TableHead className="text-right w-44">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="text-center py-8 text-danger text-xs font-medium">
              {"response" in error && (error as AxiosError<ApiErrorResponse>).response?.data?.message
                ? (error as AxiosError<ApiErrorResponse>).response?.data?.message
                : error.message || "Gagal memuat data presensi."}
            </TableCell>
          </TableRow>
        ) : isLoading ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="h-36 text-center">
              <div className="flex flex-col items-center justify-center text-text-muted space-y-2">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs">Memuat data presensi...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : attendances.length === 0 ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="py-16 text-center text-text-muted italic text-sm font-medium">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Clock size={28} className="text-text-muted/60" />
                <span>Belum ada riwayat data presensi.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          attendances.map((att, index) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const student = att.internship_placement?.student;
            const studentName = student?.full_name ?? "Siswa";
            const studentNis = student?.student_number ?? "-";
            const majorClassName = student?.class?.name ?? "-";

            const checkInTime = att.check_in_at;
            const checkOutTime = att.check_out_at;
            const needsForceOut = !!checkInTime && !checkOutTime;

            return (
              <TableRow key={att.id}>
                <TableCell className="text-center font-mono font-medium text-text-muted text-sm">
                  {rowNumber}
                </TableCell>

                {!isStudent && (
                  <TableCell>
                    <div className="min-w-0">
                      <span className="font-bold text-navy block truncate max-w-52 text-sm">
                        {studentName}
                      </span>
                      <span className="text-xs text-text-muted block font-mono">
                        NIS: {studentNis} {majorClassName && majorClassName !== "-" ? `&bull; ${majorClassName}` : ""}
                      </span>
                    </div>
                  </TableCell>
                )}

                <TableCell className="font-mono text-sm text-navy whitespace-nowrap">
                  {formatDate(att.attendance_date || att.created_at)}
                </TableCell>

                <TableCell className="font-mono text-xs text-navy">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-teal font-semibold">Masuk:</span>
                      <span>{formatTime(checkInTime)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-amber font-semibold">Pulang:</span>
                      <span>{formatTime(checkOutTime)}</span>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    {getAttendanceStatusBadge(att.attendance_status)}
                    {att.is_mock_location && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                        <AlertTriangle size={11} /> Fake GPS
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    {getVerificationStatusBadge(att.verification_status)}
                    {att.is_overtime && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal">
                        <CheckCircle2 size={11} /> Lembur
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => router.push(`/dashboard/general/attendances/${att.id}`)}
                      title="Lihat Detail Presensi"
                    >
                      <Eye size={14} className="text-primary" />
                    </Button>

                    {canValidate && needsForceOut && onOpenForceCheckout && (
                      <PermissionGate canAccess={canValidate}>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onOpenForceCheckout(att)}
                          title="Paksa Jam Pulang (Force Checkout)"
                        >
                          <LogOut size={12} className="mr-1 inline" />
                          Force Out
                        </Button>
                      </PermissionGate>
                    )}

                    {canValidate && att.verification_status !== "Approved" && onOpenVerify && (
                      <PermissionGate canAccess={canValidate}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenVerify(att)}
                        >
                          Validasi
                        </Button>
                      </PermissionGate>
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
