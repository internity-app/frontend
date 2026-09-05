"use client";

import React, { useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import TableFilter, { FilterField } from "@/components/ui/TableFilter";
import { Eye } from "lucide-react";
import { useDailyReportsQuery } from "@/hooks/queries/useJournalQueries";
import { usePagination, useDebounce } from "@/hooks";
import { DailyReport } from "@/types";

const STATUS_OPTIONS = [
  { value: "Pending", label: "Menunggu" },
  { value: "Approved", label: "Disetujui" },
  { value: "Rejected", label: "Ditolak" },
];

const FILTER_FIELDS: FilterField[] = [
  { type: "date", key: "start_date", label: "Dari Tanggal" },
  { type: "date", key: "end_date", label: "Sampai Tanggal" },
  { type: "select", key: "status", label: "Status", placeholder: "Semua Status", options: STATUS_OPTIONS },
];

interface GuardianJournalTableComponentProps {
  onView?: (journal: DailyReport) => void;
  searchTerm?: string;
}

export function GuardianJournalTableComponent({ onView, searchTerm = "" }: GuardianJournalTableComponentProps) {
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
        <div className="flex justify-center items-center py-20 bg-white rounded-lg border border-border shadow-sm">
          <div className="flex flex-col items-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mb-3"></div>
            <p className="text-sm font-semibold text-text-muted">Memuat jurnal harian...</p>
          </div>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex justify-center items-center py-20 bg-white rounded-lg border border-border shadow-sm">
          <p className="text-sm text-text-muted italic">Belum ada jurnal harian.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="w-auto">
                <TableRow>
                  <TableHead className="w-16 text-center">No</TableHead>
                  <TableHead className="w-auto">Info Siswa</TableHead>
                  <TableHead className="w-auto">Tanggal</TableHead>
                  <TableHead className="w-auto">Waktu</TableHead>
                  <TableHead className="w-auto">Kegiatan</TableHead>
                  <TableHead className="w-auto">Status</TableHead>
                  <TableHead className="w-auto text-center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report, idx) => (
                  <TableRow key={report.id}>
                    <TableCell className="text-center text-text-muted">
                      {(currentPage - 1) * perPage + idx + 1}
                    </TableCell>
                    <TableCell className="font-mono">
                      <h1 className="font-semibold text-navy">
                        {report.student_name ?? "-"}
                      </h1>
                      <p className="text-xs text-text-muted">
                        NIS: {report.nis ?? "-"} | {report.class_name ?? "-"}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {report.report_date}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-text-muted">
                      {report.start_time?.substring(0, 5)} - {report.end_time?.substring(0, 5)}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-navy" title={report.work_description}>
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
                    <TableCell className="text-center">
                      {onView && (
                        <Button variant="ghost" size="icon-sm" onClick={() => onView(report)}>
                          <Eye size={14} className="text-blue" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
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
      )}
    </div>
  );
}
