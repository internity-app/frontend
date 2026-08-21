import React, { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Loader2, Eye } from "lucide-react";
import Button from "@/components/ui/Button";
import { usePagination } from "@/hooks";
import { useWeeklyApprovalsQuery } from "@/hooks/queries/useJournalQueries";
import WeeklyReportDetailModal from "./WeeklyReportDetailModal";
import { WeeklyApproval } from "@/types";

export default function WeeklyReportTableComponent() {
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();
  const [selectedReport, setSelectedReport] = useState<WeeklyApproval | null>(null);

  const { data: response, isLoading } = useWeeklyApprovalsQuery({ page: currentPage, per_page: perPage });

  React.useEffect(() => {
    if (response?.meta) {
      setPaginationMeta({
        current_page: response.meta.current_page,
        last_page: response.meta.last_page,
        total: response.meta.total,
        per_page: response.meta.per_page,
      });
    }
  }, [response, setPaginationMeta]);

  const weeklyReports = response?.data || [];

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Minggu Ke</TableHead>
              <TableHead>Tanggal Disetujui</TableHead>
              <TableHead>Status Pembimbing (Sekolah)</TableHead>
              <TableHead>Status Industri</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-text-muted">
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                    <span>Memuat data...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : weeklyReports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-text-muted">
                  Belum ada laporan mingguan.
                </TableCell>
              </TableRow>
            ) : (
              weeklyReports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="font-mono font-medium">Minggu {report.week_number}</TableCell>
                  <TableCell className="font-mono text-sm">
                    {report.approved_at ? new Date(report.approved_at).toLocaleDateString("id-ID", { day: '2-digit', month: 'short', year: 'numeric' }) : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        report.school_status === "Approved" ? "success" :
                        report.school_status === "Rejected" ? "danger" : "warning"
                      }
                    >
                      {report.school_status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        report.company_status === "Approved" ? "success" :
                        report.company_status === "Rejected" ? "danger" : "warning"
                      }
                    >
                      {report.company_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon-sm" onClick={() => setSelectedReport(report)} title="Lihat Detail">
                      <Eye size={14} className="text-blue" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          current_page={currentPage}
          last_page={response?.meta?.last_page || 1}
          total={response?.meta?.total || 0}
          per_page={perPage}
          dataCount={weeklyReports.length}
          onPageChange={goToPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>

      <WeeklyReportDetailModal
        isOpen={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        report={selectedReport}
      />
    </div>
  );
}
