import React from "react";
import { DailyReport } from "@/types";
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
}: ValidateJournalTableComponentProps) {
  const getStatusBadge = (status?: string) => {
    if (!status || status === "Pending") {
      return <Badge variant="warning">Menunggu Validasi</Badge>;
    }
    if (status === "Approved") {
      return <Badge variant="success">Disetujui</Badge>;
    }
    if (status === "Rejected") {
      return <Badge variant="danger">Ditolak</Badge>;
    }
    return <Badge variant="neutral">{status}</Badge>;
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead>Siswa</TableHead>
          <TableHead>Deskripsi Aktivitas</TableHead>
          <TableHead>Alat / Tools</TableHead>
          <TableHead>Status Jurnal</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {journals.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="py-20 text-center text-zinc-400 italic text-sm md:text-base">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-zinc-300" />
                <span>Tidak ada jurnal laporan harian pada tanggal {selectedDate}.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          journals.map((journal: DailyReport, index: number) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const studentUser = journal.internshipPlacement?.student?.user;
            const studentName = studentUser?.full_name || journal.internshipPlacement?.student?.full_name || "Siswa";
            const studentUsername = studentUser?.username || "siswa";

            return (
              <TableRow key={journal.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                  {rowNumber}
                </TableCell>
                <TableCell>
                  <div className="min-w-0">
                    <span className="font-bold text-zinc-950 block truncate max-w-45">
                      {studentName}
                    </span>
                    <span className="text-sm text-zinc-400 block font-mono">
                      @{studentUsername}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-zinc-700 max-w-xs truncate">
                  {journal.work_description}
                </TableCell>
                <TableCell className="text-zinc-500 font-mono text-sm max-w-xs truncate">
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
                    {canValidate && journal.report_status === "Pending" && (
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
