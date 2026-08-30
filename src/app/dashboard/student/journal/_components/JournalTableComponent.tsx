"use client";

import React, { useMemo, useState } from "react";
import { TablePagination } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import TableFilter, { FilterField } from "@/components/ui/TableFilter";
import { Edit2, Eye, Trash2, Clock, Calendar } from "lucide-react";
import { useDailyReportsQuery } from "@/hooks/queries/useJournalQueries";
import { useDeleteDailyReportMutation } from "@/hooks/mutations/useJournalMutations";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { DailyReport } from "@/types";
import AlertModal from "@/components/ui/AlertModal";

const STATUS_OPTIONS = [
  { value: "Draft", label: "Draft" },
  { value: "Submitted", label: "Menunggu" },
  { value: "Approved", label: "Disetujui" },
  { value: "Revision", label: "Revisi" },
  { value: "Rejected", label: "Ditolak" },
];

const FILTER_FIELDS: FilterField[] = [
  { type: "date", key: "start_date", label: "Dari Tanggal" },
  { type: "date", key: "end_date", label: "Sampai Tanggal" },
  { type: "select", key: "status", label: "Status", placeholder: "Semua Status", options: STATUS_OPTIONS },
];

interface JournalTableComponentProps {
  onEdit?: (journal: DailyReport) => void;
  onView?: (journal: DailyReport) => void;
  searchTerm?: string;
}

export function JournalTableComponent({ onEdit, onView, searchTerm = "" }: JournalTableComponentProps) {
  const debouncedSearch = useDebounce(searchTerm, 400);
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();
  const [filters, setFilters] = useState<Record<string, string>>({ start_date: "", end_date: "", status: "" });

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    goToPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ start_date: "", end_date: "", status: "" });
    goToPage(1);
  };

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: perPage,
    search: debouncedSearch || undefined,
    start_date: filters.start_date || undefined,
    end_date: filters.end_date || undefined,
    status: filters.status || undefined,
  }), [currentPage, perPage, debouncedSearch, filters.start_date, filters.end_date, filters.status]);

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
    <div className="flex flex-col gap-6">
      <TableFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
        fields={FILTER_FIELDS}
      />

      {isLoading ? (
        <div className="flex justify-center items-center py-20 bg-white rounded-xl border border-border shadow-sm">
          <div className="flex flex-col items-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mb-3"></div>
            <p className="text-sm font-semibold text-text-muted">Memuat jurnal harian...</p>
          </div>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex justify-center items-center py-20 bg-white rounded-xl border border-border shadow-sm">
          <p className="text-sm text-text-muted italic">Belum ada jurnal harian.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {reports.map((report) => (
            <div key={report.id} className="group relative flex flex-col bg-white rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              {/* Status Badge overlay */}
              <div className="absolute top-3 right-3 z-10">
                <Badge
                  variant={
                    report.report_status === "Approved" ? "success" :
                    report.report_status === "Rejected" ? "danger" :
                    report.report_status === "Revision" ? "warning" :
                    report.report_status === "Submitted" || report.report_status === "Pending" ? "warning" : "neutral"
                  }
                  className="shadow-sm border-white"
                >
                  {(() => {
                    const statuses: Record<string, string> = {
                      Draft: "Draft",
                      Submitted: "Menunggu",
                      Pending: "Menunggu",
                      Approved: "Disetujui",
                      Revision: "Revisi",
                      Rejected: "Ditolak",
                    };
                    return statuses[report.report_status] || report.report_status;
                  })()}
                </Badge>
              </div>

              {/* Content */}
              <div className="flex flex-col flex-1 p-5 gap-3 pt-12">
                <div className="flex justify-between items-start text-xs text-text-muted font-medium font-mono gap-2 mb-1">
                  <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-md">
                    <Calendar size={13} /> {report.report_date}
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-md">
                    <Clock size={13} /> {report.start_time?.substring(0, 5)} - {report.end_time?.substring(0, 5)}
                  </div>
                </div>

                <h3 className="text-sm font-semibold text-navy line-clamp-3 leading-relaxed flex-1 whitespace-pre-wrap">
                  {report.work_description}
                </h3>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-3 mt-auto border-t border-border">
                  {onView && (
                    <Button variant="ghost" size="sm" onClick={() => onView(report)} className="text-blue hover:text-blue hover:bg-blue-50/50">
                      <Eye size={16} className="mr-1.5" /> Lihat
                    </Button>
                  )}
                  {onEdit && report.report_status !== "Approved" && report.report_status !== "Rejected" && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onEdit(report)}
                        className="text-amber border-amber-200 hover:bg-amber-50"
                      >
                        <Edit2 size={16} />
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => showAlert({
                          title: "Hapus Jurnal Harian",
                          message: "Apakah Anda yakin ingin menghapus jurnal harian ini? Data yang dihapus tidak dapat dikembalikan.",
                          variant: "danger",
                          showCancel: true,
                          confirmText: "Ya, Hapus",
                          onConfirm: () => handleDelete(report.id)
                        })}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination wrapper */}
      <div className="bg-white px-5 py-4 rounded-xl border border-border shadow-sm">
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
