import { DailyReport, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Eye, Info } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface ValidateJournalTableComponentProps {
  journals: DailyReport[];
  isLoading?: boolean;
  canValidate: boolean;
  currentPage: number;
  perPage: number;
  selectedDate: string;
  onVerify: (journal: DailyReport) => void;
  onDetail: (journal: DailyReport) => void;
  error?: AxiosError<ApiErrorResponse> | null;
}

export function ValidateJournalTableComponent({
  journals,
  isLoading = false,
  canValidate,
  currentPage,
  perPage,
  selectedDate,
  onVerify,
  onDetail,
  error,
}: ValidateJournalTableComponentProps) {
  const getStatusBadge = (status?: string) => {
    if (!status || status === "Submitted" || status === "Pending") {
      return <Badge variant="warning">Menunggu Validasi</Badge>;
    }
    if (status === "Approved") {
      return <Badge variant="success">Disetujui</Badge>;
    }
    if (status === "Rejected") {
      return <Badge variant="danger">Ditolak</Badge>;
    }
    if (status === "Revision") {
      return <Badge variant="warning">Revisi</Badge>;
    }
    return <Badge variant="neutral">{status}</Badge>;
  };

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">Siswa</TableHead>
          <TableHead className="w-auto">Tanggal</TableHead>
          <TableHead className="w-auto">Deskripsi Aktivitas</TableHead>
          <TableHead className="w-auto">Alat / Tools</TableHead>
          <TableHead className="w-auto">Status Jurnal</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : journals.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={7} className="py-20 text-center text-text-muted italic text-sm md:text-base">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-text-muted opacity-50" />
                <span>Tidak ada jurnal laporan harian pada tanggal {selectedDate}.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          journals.map((journal: DailyReport, index: number) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const studentName = journal.student_name ?? "Siswa";
            const studentNis = journal.nis ?? "-";

            return (
              <TableRow key={journal.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-text-muted">
                  {rowNumber}
                </TableCell>
                <TableCell>
                  <div className="min-w-0">
                    <span className="font-bold text-navy block truncate max-w-45">
                      {studentName}
                    </span>
                    <span className="text-sm text-text-muted block font-mono">
                      NIS: {studentNis}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm text-navy whitespace-nowrap">
                  {journal.report_date ? new Date(journal.report_date).toLocaleDateString("id-ID", { day: '2-digit', month: 'short', year: 'numeric' }) : "-"}
                </TableCell>
                <TableCell className="text-navy max-w-xs truncate">
                  {journal.work_description}
                </TableCell>
                <TableCell className="text-text-muted font-mono text-sm max-w-xs truncate">
                  {journal.tools || "-"}
                </TableCell>
                <TableCell>
                  {getStatusBadge(journal.report_status)}
                </TableCell>
                <TableCell className="text-right w-24">
                  <div className="flex justify-end items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onDetail(journal)}
                      title="Lihat Detail Jurnal"
                    >
                      <Eye size={14} />
                    </Button>
                    {canValidate && journal.report_status !== "Approved" && (
                      <PermissionGate canAccess={canValidate}>
                        <Button
                          variant="solid"
                          size="sm"
                          onClick={() => onVerify(journal)}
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
