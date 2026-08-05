
import { WeeklyApproval, InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Eye, PenTool, CheckCircle2, Clock, Info } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface ValidateWeeklyTableComponentProps {
  approvals: WeeklyApproval[];
  isLoading?: boolean;
  canValidate: boolean;
  currentPage: number;
  perPage: number;
  getWeekDateRange: (placement: InternshipPlacement | undefined, weekNumber: number) => { text: string };
  onVerify: (approval: WeeklyApproval) => void;
  onDetail: (approval: WeeklyApproval) => void;
}

export function ValidateWeeklyTableComponent({
  approvals,
  isLoading = false,
  canValidate,
  currentPage,
  perPage,
  getWeekDateRange,
  onVerify,
  onDetail,
}: ValidateWeeklyTableComponentProps) {
  const getStatusBadge = (status?: string) => {
    if (status === "Approved" || status === "approved") {
      return (
        <Badge variant="success">
          <CheckCircle2 size={12} className="mr-1 inline" /> Disetujui
        </Badge>
      );
    }
    return (
      <Badge variant="neutral">
        <Clock size={12} className="mr-1 inline" /> Pending
      </Badge>
    );
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead>Siswa & Kelas</TableHead>
          <TableHead>Instansi / Perusahaan</TableHead>
          <TableHead className="text-center">Minggu Ke</TableHead>
          <TableHead>Rentang Tanggal</TableHead>
          <TableHead>Persetujuan Sekolah</TableHead>
          <TableHead>Persetujuan Industri</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {approvals.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={8} className="py-20 text-center text-zinc-400 italic text-sm md:text-base font-semibold">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-zinc-300" />
                <span>Tidak ada laporan persetujuan mingguan yang cocok.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          approvals.map((app: WeeklyApproval, index: number) => {
            const placement = app.internship_placement || app.placement;
            const dateRange = getWeekDateRange(placement, app.week_number);
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const studentUser = placement?.student?.user;
            const studentName = studentUser?.full_name || placement?.student?.full_name || "Siswa";
            const studentNis = placement?.student?.student_number || placement?.student?.nis || "-";
            const classNameStr = placement?.student?.class?.name || "-";
            const companyName = placement?.company?.name || "-";
            const branchName = placement?.company_branch?.name || "Pusat";

            return (
              <TableRow key={app.id}>
                <TableCell className="text-center font-mono font-medium text-zinc-400 text-sm md:text-base">
                  {rowNumber}
                </TableCell>
                <TableCell>
                  <div className="min-w-0">
                    <span className="font-bold text-zinc-950 block truncate max-w-48 text-sm md:text-base">
                      {studentName}
                    </span>
                    <span className="text-xs md:text-sm text-zinc-400 block font-mono">
                      NIS: {studentNis}{classNameStr && classNameStr !== "-" ? ` | ${classNameStr}` : ""}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-0">
                    <span className="font-bold text-zinc-800 block truncate text-sm md:text-base">
                      {companyName}
                    </span>
                    <span className="text-xs md:text-sm text-zinc-400 block truncate">
                      {branchName}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="font-bold text-zinc-900 text-sm md:text-base text-center">
                  {app.week_number}
                </TableCell>
                <TableCell className="text-zinc-700 font-medium text-sm md:text-base">
                  {dateRange.text}
                </TableCell>
                <TableCell>
                  {getStatusBadge(app.school_status)}
                </TableCell>
                <TableCell>
                  {getStatusBadge(app.company_status)}
                </TableCell>
                <TableCell className="text-right w-24">
                  <div className="flex justify-end items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDetail(app)}
                      title="Lihat Detail Jurnal & Absensi Mingguan"
                    >
                      <Eye size={14} />
                      <span>Detail</span>
                    </Button>

                    {canValidate && (
                      <PermissionGate canAccess={canValidate}>
                        <Button
                          variant="solid"
                          size="sm"
                          onClick={() => onVerify(app)}
                        >
                          <PenTool size={14} />
                          <span>Validasi</span>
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
