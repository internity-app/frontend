"use client";

import React, { useMemo } from "react";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell, TablePagination } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Edit2, Eye, Trash2 } from "lucide-react";
import { useDailyReportsQuery } from "@/hooks/queries/useJournalQueries";
import { useDeleteDailyReportMutation } from "@/hooks/mutations/useJournalMutations";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { DailyReport } from "@/types";
import AlertModal from "@/components/ui/AlertModal";

interface JournalTableComponentProps {
  onEdit?: (journal: DailyReport) => void;
  onView?: (journal: DailyReport) => void;
  searchTerm?: string;
}

export function JournalTableComponent({ onEdit, onView, searchTerm = "" }: JournalTableComponentProps) {
  const debouncedSearch = useDebounce(searchTerm, 400);
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: perPage,
    search: debouncedSearch || undefined,
  }), [currentPage, perPage, debouncedSearch]);

  const { data: response, isLoading } = useDailyReportsQuery(queryParams);

  React.useEffect(() => {
    if (response?.meta) {
      setPaginationMeta(response.meta);
    }
  }, [response, setPaginationMeta]);

  const deleteMutation = useDeleteDailyReportMutation();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id, {
      onSuccess: () => closeAlert(),
    });
  };

  const reports = response?.data || [];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">No</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead>Waktu</TableHead>
              <TableHead>Kegiatan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-text-muted">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal border-t-transparent mb-2"></div>
                  <p className="text-xs font-semibold">Memuat jurnal harian...</p>
                </TableCell>
              </TableRow>
            ) : reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-text-muted italic text-xs">
                  Belum ada jurnal harian.
                </TableCell>
              </TableRow>
            ) : (
              reports.map((report, index) => (
                <TableRow key={report.id}>
                  <TableCell className="text-center font-mono text-text-muted">
                    {(currentPage - 1) * perPage + index + 1}
                  </TableCell>
                  <TableCell className="font-mono">{report.report_date}</TableCell>
                  <TableCell className="font-mono">
                    {report.start_time} - {report.end_time}
                  </TableCell>
                  <TableCell className="max-w-75 truncate">
                    {report.work_description}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        report.report_status === "Approved" ? "success" :
                        report.report_status === "Rejected" ? "danger" :
                        report.report_status === "Pending" ? "warning" : "neutral"
                      }
                    >
                      {report.report_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {onView && (<Button variant="ghost" size="icon-sm" onClick={() => onView(report)}>
                        <Eye size={14} className="text-blue" />
                      </Button>)}                      {onEdit && report.report_status !== "Approved" && (
                        <>
                          <Button 
                            variant="outline" 
                            size="icon-sm" 
                            onClick={() => onEdit(report)}
                          >
                            <Edit2 size={13} className="text-amber" />
                          </Button>
                          <Button 
                            variant="danger" 
                            size="icon-sm" 
                            onClick={() => showAlert({
                              title: "Hapus Jurnal Harian",
                              message: "Apakah Anda yakin ingin menghapus jurnal harian ini? Data yang dihapus tidak dapat dikembalikan.",
                              variant: "danger",
                              showCancel: true,
                              confirmText: "Ya, Hapus",
                              onConfirm: () => handleDelete(report.id)
                            })}
                          >
                            <Trash2 size={13} />
                          </Button>
                        </>
                      )}
                    </div>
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
          dataCount={reports.length}
          onPageChange={goToPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>

      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}



