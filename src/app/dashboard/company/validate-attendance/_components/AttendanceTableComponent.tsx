import { Attendance, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Info, LogOut } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { formatTime } from "@/lib/utils";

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
  const getAttendanceStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">Belum Presensi</Badge>;
    const statusLabels: Record<string, { label: string, variant: "success" | "warning" | "danger" | "neutral" }> = {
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
    
    const mapped = statusLabels[status];
    return mapped ? <Badge variant={mapped.variant}>{mapped.label}</Badge> : <Badge variant="neutral">{status}</Badge>;
  };

  const getVerificationStatusBadge = (status?: string | null) => {
    if (!status) return <span className="text-xs text-text-muted font-mono">-</span>;
    if (status === "Approved") return <Badge variant="success">Disetujui</Badge>;
    if (status === "Rejected") return <Badge variant="danger">Ditolak</Badge>;
    return <Badge variant="warning">Pending</Badge>;
  };

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead className="w-auto">Siswa</TableHead>
          <TableHead className="w-auto">Tanggal</TableHead>
          <TableHead className="w-auto">Waktu Presensi (Masuk / Pulang)</TableHead>
          <TableHead className="w-auto">Status Kehadiran</TableHead>
          <TableHead className="w-auto">Status Validasi Pembimbing</TableHead>
          <TableHead className="text-right w-44">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : items.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={7} className="py-16 text-center text-text-muted italic">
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

                <TableCell className="font-mono text-sm text-navy whitespace-nowrap">
                  {(() => {
                    const dateVal = att.attendance_date || att.created_at;
                    return dateVal ? new Date(dateVal).toLocaleDateString("id-ID", { day: '2-digit', month: 'short', year: 'numeric' }) : "-";
                  })()}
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
