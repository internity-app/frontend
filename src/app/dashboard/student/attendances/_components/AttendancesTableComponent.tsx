"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import FileViewer from "@/components/ui/FileViewer";
import { LogOut, CheckCircle2, AlertTriangle, Clock, Loader2, MapPin, Building, Eye } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { AttendanceRecord, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { formatTime, formatDate, getStorageUrl } from "@/lib/utils";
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
  const { hasRoleType } = useAuthStore();
  const router = useRouter();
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
    if (!status) return <span className="text-xs text-slate-500 font-mono">-</span>;
    if (status === "Approved") return <Badge variant="success">Disetujui</Badge>;
    if (status === "Rejected") return <Badge variant="danger">Ditolak</Badge>;
    return <Badge variant="warning">Pending</Badge>;
  };

  const colSpanCount = isStudent ? 7 : 8;

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          {!isStudent && <TableHead className="w-auto">Siswa & Tempat PKL</TableHead>}
          <TableHead className="w-auto">Tanggal & Lokasi</TableHead>
          <TableHead className="w-auto">Check-In (Masuk)</TableHead>
          <TableHead className="w-auto">Check-Out (Pulang)</TableHead>
          <TableHead className="w-auto">Status Kehadiran</TableHead>
          <TableHead className="w-auto">Status Validasi</TableHead>
          <TableHead className="text-right w-32">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="text-center py-8 text-red-600 text-xs font-medium">
              {"response" in error && (error as AxiosError<ApiErrorResponse>).response?.data?.message
                ? (error as AxiosError<ApiErrorResponse>).response?.data?.message
                : error.message || "Gagal memuat data presensi."}
            </TableCell>
          </TableRow>
        ) : isLoading ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="h-36 text-center">
              <div className="flex flex-col items-center justify-center text-slate-500 space-y-2">
                <Loader2 className="h-6 w-6 animate-spin text-teal-internity" />
                <span className="text-xs">Memuat data presensi...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : attendances.length === 0 ? (
          <TableRow>
            <TableCell colSpan={colSpanCount} className="py-16 text-center text-slate-500 italic text-sm font-medium">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Clock size={28} className="text-slate-500/60" />
                <span>Belum ada riwayat data presensi.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          attendances.map((att, index) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const placement = att.internship_placement;
            const student = placement?.student;
            const studentName = student?.full_name ?? "Siswa";
            const studentNis = student?.student_number ?? "-";
            const majorClassName = student?.class?.name ?? "-";
            const companyName = placement?.company?.name;
            const companyBranchName = placement?.company_branch?.name;

            const checkInTime = att.check_in_at;
            const checkOutTime = att.check_out_at;
            const needsForceOut = !!checkInTime && !checkOutTime;

            const checkInFileUrl =
              att.check_in_file?.file_path ||
              att.check_in_file_url ||
              att.check_in_file_path;

            const checkOutFileUrl =
              att.check_out_file?.file_path ||
              att.check_out_file_url ||
              att.check_out_file_path;

            return (
              <TableRow key={att.id}>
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
                      {majorClassName && majorClassName !== "-" && (
                        <span className="text-xs text-slate-500 block">
                          Kelas: {majorClassName}
                        </span>
                      )}
                      {student?.class?.major?.name && (
                        <span className="text-xs text-slate-500 block">
                          Jurusan: {student.class.major.name}
                        </span>
                      )}
                      {companyName && (
                        <span className="text-[11px] text-slate-500 block truncate max-w-52 pt-0.5" title={companyBranchName || companyName}>
                          <Building size={11} className="inline mr-1 text-teal-internity shrink-0" />
                          {companyBranchName || companyName}
                        </span>
                      )}
                    </div>
                  </TableCell>
                )}

                <TableCell>
                  <div className="space-y-1">
                    <span className="font-mono text-sm text-navy-internity block font-semibold whitespace-nowrap">
                      {formatDate(att.attendance_date || att.created_at)}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge variant="neutral">
                        <MapPin size={10} className="mr-1 text-teal-internity" />
                        {att.attendance_location}
                      </Badge>
                      {att.is_inside_geofence !== null && att.is_inside_geofence !== undefined && (
                        <Badge
                          variant={att.is_inside_geofence ? "success" : "warning"}
                        >
                          {att.is_inside_geofence ? "Dalam Radius" : "Luar Radius"}
                        </Badge>
                      )}
                      {att.distance_meter !== null && att.distance_meter !== undefined && (
                        <span className="text-[10px] text-slate-500 font-mono">{att.distance_meter}m</span>
                      )}
                    </div>
                  </div>
                </TableCell>

                {/* Check-In Column */}
                <TableCell>
                  <div className="flex flex-col items-start gap-1.5">
                    <span className="font-mono text-xs font-bold text-teal-internity whitespace-nowrap">
                      {formatTime(checkInTime)}
                    </span>
                    {checkInFileUrl && (
                      <FileViewer
                        fileUrl={getStorageUrl(checkInFileUrl)}
                        fileName={att.check_in_file?.file_name || `Selfie Check-In (${studentName})`}
                        fileSize={att.check_in_file?.file_size}
                        variant="thumbnail"
                        label="Foto Masuk"
                      />
                    )}
                    {att.check_in_notes && (
                      <p className="text-[11px] text-teal-internity-900 bg-teal-internity/10 p-1 rounded border border-teal-internity/20 whitespace-normal wrap-wrap-break-words max-w-64" title={att.check_in_notes}>
                        &quot;{att.check_in_notes}&quot;
                      </p>
                    )}
                  </div>
                </TableCell>

                {/* Check-Out Column */}
                <TableCell>
                  <div className="flex flex-col items-start gap-1.5">
                    <span className="font-mono text-xs font-bold text-amber-500 whitespace-nowrap">
                      {checkOutTime ? formatTime(checkOutTime) : "Belum Out"}
                    </span>
                    {checkOutFileUrl && (
                      <FileViewer
                        fileUrl={getStorageUrl(checkOutFileUrl)}
                        fileName={att.check_out_file?.file_name || `Selfie Check-Out (${studentName})`}
                        fileSize={att.check_out_file?.file_size}
                        variant="thumbnail"
                        label="Foto Pulang"
                      />
                    )}
                    {att.check_out_notes && (
                      <p className="text-[11px] text-amber-500-900 bg-amber-500/10 p-1 rounded border border-amber-500/20 whitespace-normal wrap-break-words max-w-64" title={att.check_out_notes}>
                        &quot;{att.check_out_notes}&quot;
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    {getAttendanceStatusBadge(att.attendance_status)}
                    {att.is_mock_location && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-500-600">
                        <AlertTriangle size={11} /> Fake GPS
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    {getVerificationStatusBadge(att.verification_status)}
                    {att.is_overtime && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-internity">
                        <CheckCircle2 size={11} /> Lembur
                      </span>
                    )}
                    {att.notes && (
                      <p className="text-[11px] text-slate-500 italic whitespace-normal wrap-break-words max-w-56" title={att.notes}>
                        {att.notes}
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => router.push(`/dashboard/student/attendances/${att.id}`)}
                      title="Lihat Detail Presensi"
                      className="cursor-pointer"
                    >
                      <Eye size={14} className="text-teal-internity" />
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
