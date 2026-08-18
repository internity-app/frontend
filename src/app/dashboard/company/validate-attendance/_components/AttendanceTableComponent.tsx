import { Attendance, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Info, LogOut } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface AttendanceTableComponentProps {
  items: Attendance[];
  isLoading: boolean;
  canValidate: boolean;
  currentPage: number;
  itemsPerPage: number;
  onOpenVerify: (attendance: Attendance) => void;
  onOpenForceCheckout: (attendance: Attendance) => void;
  error?: AxiosError<ApiErrorResponse> | null;
}

export function AttendanceTableComponent({
  items,
  isLoading,
  canValidate,
  currentPage,
  itemsPerPage,
  onOpenVerify,
  onOpenForceCheckout,
  error,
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
    if (!status) return <span className="text-xs text-text-muted font-mono">-</span>;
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
        {error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : items.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="py-16 text-center text-text-muted italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-text-muted opacity-50" />
                <span>Belum ada data presensi siswa pada tanggal ini.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          items.map((att, index) => {
            const rowNumber = index + 1 + (currentPage - 1) * itemsPerPage;
            const student = att.internship_placement?.student;
            const studentName = student?.full_name ?? "Siswa";
            const studentNis = student?.student_number ?? "-";
            const majorClassName = student?.class?.name ?? "-";

            const checkInTime = att.check_in_at;
            const checkOutTime = att.check_out_at;

            const needsForceOut = !!checkInTime && !checkOutTime;

            return (
              <TableRow key={att.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-text-muted">
                  {rowNumber}
                </TableCell>

                <TableCell className="font-bold text-navy">
                  <div>{studentName}</div>
                  <div className="text-xs text-text-muted font-mono font-normal">
                    NIS: {studentNis}
                  </div>
                  <div className="text-xs text-text-muted font-mono font-normal">
                    Kelas: {majorClassName}
                  </div>
                </TableCell>

                <TableCell className="font-mono text-xs text-navy">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1">
                      <span className="text-teal font-semibold">Masuk:</span>
                      <span>{formatTime(checkInTime)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-amber font-semibold">Pulang:</span>
                      <span>{formatTime(checkOutTime)}</span>
                    </div>
                  </div>
                </TableCell>

                <TableCell>{getAttendanceStatusBadge(att.attendance_status)}</TableCell>

                <TableCell>{getVerificationStatusBadge(att.verification_status)}</TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    {needsForceOut && (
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
                    {att.verification_status !== "Approved" && (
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
