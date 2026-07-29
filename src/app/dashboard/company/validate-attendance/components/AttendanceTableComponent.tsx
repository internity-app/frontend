import React from "react";
import { Student, Attendance, InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Plus, Info, LogOut } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

export interface MergedAttendanceItem {
  id: number;
  placement: InternshipPlacement | null;
  student: Student | null;
  attendance: Attendance | null;
  yesterdayAttendance?: Attendance | null;
}

interface AttendanceTableComponentProps {
  items: MergedAttendanceItem[];
  isLoading: boolean;
  canValidate: boolean;
  currentPage: number;
  itemsPerPage: number;
  onOpenVerify: (attendance: Attendance) => void;
  onOpenForceCheckout: (attendance: Attendance) => void;
  onOpenManualAbsen: (student: Student) => void;
}

export function AttendanceTableComponent({
  items,
  isLoading,
  canValidate,
  currentPage,
  itemsPerPage,
  onOpenVerify,
  onOpenForceCheckout,
  onOpenManualAbsen,
}: AttendanceTableComponentProps) {
  const formatTime = (timeStr?: string | null) => {
    if (!timeStr) return "-";
    if (timeStr.includes("T")) {
      const parts = timeStr.split("T");
      if (parts[1]) {
        return parts[1].substring(0, 5);
      }
    }
    if (timeStr.includes(" ")) {
      const parts = timeStr.split(" ");
      if (parts[1]) {
        return parts[1].substring(0, 5);
      }
    }
    return timeStr.slice(0, 5);
  };

  const getAttendanceStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">Belum Presensi</Badge>;
    if (status === "Present" || status === "Hadir") return <Badge variant="success">Hadir</Badge>;
    if (status === "Late" || status === "Terlambat") return <Badge variant="warning">Terlambat</Badge>;
    if (status === "Permission" || status === "Izin") return <Badge variant="neutral">Izin</Badge>;
    if (status === "Sick" || status === "Sakit") return <Badge variant="neutral">Sakit</Badge>;
    if (status === "Absent" || status === "Alpa") return <Badge variant="danger">Alpa</Badge>;
    return <Badge variant="neutral">{status}</Badge>;
  };

  const getVerificationStatusBadge = (status?: string | null) => {
    if (!status) return <span className="text-xs text-zinc-400 font-mono">-</span>;
    if (status === "Approved") return <Badge variant="success">Disetujui</Badge>;
    if (status === "Rejected") return <Badge variant="danger">Ditolak</Badge>;
    return <Badge variant="warning">Pending</Badge>;
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead>Siswa</TableHead>
          <TableHead>Waktu Presensi (Masuk / Pulang)</TableHead>
          <TableHead>Status Kehadiran</TableHead>
          <TableHead>Status Validasi Pembimbing</TableHead>
          <TableHead className="text-right w-44">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="py-16 text-center text-zinc-400 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-zinc-300" />
                <span>Belum ada data presensi atau alokasi siswa magang pada tanggal ini.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          items.map((item, index) => {
            const rowNumber = index + 1 + (currentPage - 1) * itemsPerPage;
            const student = item.student;
            const att = item.attendance;
            const studentName = student?.full_name || item.placement?.student?.full_name || "Siswa";
            const studentNis = student?.student_number || item.placement?.student?.student_number || "-";
            const majorClassName = student?.class?.name || (student as unknown as Record<string, unknown>)?.class_name as string || student?.major?.name || "-";
            const attRecord = att as unknown as Record<string, unknown> | null;

            const todayNeedsForceOut = att && (att.check_in_at || attRecord?.check_in_time) && !att.check_out_at && !(attRecord?.check_out_time);
            const forceOutTarget = todayNeedsForceOut ? att : item.yesterdayAttendance;
            const isYesterdayTarget = !todayNeedsForceOut && !!item.yesterdayAttendance;
            const hasNotCheckedInToday = !att || (!att.check_in_at && !(attRecord?.check_in_time));

            return (
              <TableRow key={item.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                  {rowNumber}
                </TableCell>

                <TableCell className="font-bold text-zinc-950">
                  <div>{studentName}</div>
                  <div className="text-xs text-zinc-500 font-mono font-normal">
                    NIS: {studentNis} • {majorClassName}
                  </div>
                </TableCell>

                <TableCell className="font-mono text-xs text-zinc-700">
                  {att ? (
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1">
                        <span className="text-emerald-600 font-semibold">Masuk:</span>
                        <span>{formatTime(att.check_in_at || (attRecord?.check_in_time as string))}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-amber-600 font-semibold">Pulang:</span>
                        <span>{formatTime(att.check_out_at || (attRecord?.check_out_time as string))}</span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-zinc-400 italic">Belum Melakukan Presensi</span>
                  )}
                </TableCell>

                <TableCell>{getAttendanceStatusBadge((attRecord?.status as string) || att?.verification_status)}</TableCell>

                <TableCell>{getVerificationStatusBadge(att?.verification_status)}</TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    {forceOutTarget && (
                      <PermissionGate canAccess={canValidate}>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onOpenForceCheckout(forceOutTarget)}
                          title={isYesterdayTarget ? "Force Checkout Presensi Kemarin" : "Paksa Jam Pulang (Force Checkout)"}
                        >
                          <LogOut size={12} className="mr-1 inline" />
                          {isYesterdayTarget ? "Force Out Kemarin" : "Force Out"}
                        </Button>
                      </PermissionGate>
                    )}
                    {att && att.verification_status === "Pending" && (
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
                    {hasNotCheckedInToday && student && (
                      <PermissionGate canAccess={canValidate}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenManualAbsen(student)}
                          title="Absen Manual Siswa Hari Ini"
                        >
                          <Plus size={12} className="mr-1 inline" />
                          Absen Manual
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
