import { WeeklyApproval, InternshipPlacement, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Eye, PenTool, CheckCircle2, Clock, Info } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";

interface ValidateWeeklyTableComponentProps {
  approvals: WeeklyApproval[];
  isLoading?: boolean;
  canValidate: boolean;
  currentPage: number;
  perPage: number;
  getWeekDateRange: (placement: InternshipPlacement | undefined, weekNumber: number) => { text: string };
  onVerify: (approval: WeeklyApproval) => void;
  onDetail: (approval: WeeklyApproval) => void;
  error?: AxiosError<ApiErrorResponse> | null;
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
  error,
}: ValidateWeeklyTableComponentProps) {
  const { hasRoleType } = useAuthStore();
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
    return (
      <Badge variant="neutral">
        <Clock size={12} className="mr-1 inline" /> Pending
      </Badge>
    );
  };

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">Siswa & Kelas</TableHead>
          <TableHead className="w-auto">Instansi / Perusahaan</TableHead>
          <TableHead className="text-center">Minggu Ke</TableHead>
          <TableHead className="w-auto">Rentang Tanggal</TableHead>
          <TableHead className="w-auto">Persetujuan Sekolah</TableHead>
          <TableHead className="w-auto">Persetujuan Industri</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : approvals.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={8} className="py-20 text-center text-text-muted italic text-sm md:text-base font-semibold">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-zinc-300" />
                <span>Tidak ada laporan persetujuan mingguan yang cocok.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          approvals.map((app: WeeklyApproval, index: number) => {
            const placement = app.internship_placement;
            const dateRange = getWeekDateRange(placement, app.week_number);
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const studentName = placement?.student?.full_name ?? "Siswa";
            const studentNis = placement?.student?.student_number ?? "-";
            const classNameStr = placement?.student?.class?.name ?? "-";
            const companyName = placement?.company?.name ?? "-";
            const branchName = placement?.company_branch?.name ?? "Pusat";

            return (
              <TableRow key={app.id}>
                <TableCell className="text-center font-mono font-medium text-text-muted text-sm md:text-base">
                  {rowNumber}
                </TableCell>
                <TableCell>
                  <div className="min-w-0">
                    <span className="font-bold text-navy block truncate max-w-48 text-sm md:text-base">
                      {studentName}
                    </span>
                    <span className="text-xs md:text-sm text-text-muted block font-mono">
                      NIS: {studentNis}{classNameStr && classNameStr !== "-" ? ` | ${classNameStr}` : ""}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-0">
                    <span className="font-bold text-navy block truncate text-sm md:text-base">
                      {companyName}
                    </span>
                    <span className="text-xs md:text-sm text-text-muted block truncate">
                      {branchName}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="font-bold text-navy text-sm md:text-base text-center">
                  {app.week_number}
                </TableCell>
                <TableCell className="text-navy font-medium text-sm md:text-base">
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
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(app)}
                      title="Lihat Detail Jurnal & Absensi Mingguan"
                    >
                      <Eye size={14} className="text-blue" />
                    </Button>

                    {canValidate && ((isSchool && app.school_status !== "Approved") || (isCompany && app.company_status !== "Approved") || (!isSchool && !isCompany && app.company_status !== "Approved")) && (
                      <PermissionGate canAccess={canValidate}>
                        <Button
                          variant="solid"
                          size="icon-sm"
                          onClick={() => onVerify(app)}
                          title="Validasi"
                        >
                          <PenTool size={14} />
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
