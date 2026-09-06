"use client";

import React, { useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import TableFilter, { FilterField } from "@/components/ui/TableFilter";
import { Leave } from "@/types";
import { useLeavesQuery } from "@/hooks/queries/useLeaveQueries";
import { usePagination } from "@/hooks/usePagination";

import { FileText, Loader2, CheckCircle2, Clock, XCircle, Eye, Edit3, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "Pending", label: "Menunggu" },
  { value: "Approved", label: "Disetujui" },
  { value: "Rejected", label: "Ditolak" },
];

const FILTER_FIELDS: FilterField[] = [
  { type: "date", key: "start_date", label: "Dari Tanggal" },
  { type: "date", key: "end_date", label: "Sampai Tanggal" },
  { type: "select", key: "school_approval_status", label: "Status Pembimbing", placeholder: "Semua Status", options: STATUS_OPTIONS },
  { type: "select", key: "company_approval_status", label: "Status Industri", placeholder: "Semua Status", options: STATUS_OPTIONS },
];

interface LeaveTableProps {
  onView?: (leave: Leave) => void;
  onEdit?: (leave: Leave) => void;
  onDelete?: (leave: Leave) => void;
}

export default function LeaveTableComponent({ onView, onEdit, onDelete }: LeaveTableProps = {}) {
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();
  const [filters, setFilters] = useState<Record<string, string>>({
    start_date: "", end_date: "", school_approval_status: "", company_approval_status: "",
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    goToPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ start_date: "", end_date: "", school_approval_status: "", company_approval_status: "" });
    goToPage(1);
  };

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: perPage,
    start_date: filters.start_date || undefined,
    end_date: filters.end_date || undefined,
    school_approval_status: filters.school_approval_status || undefined,
    company_approval_status: filters.company_approval_status || undefined,
  }), [currentPage, perPage, filters.start_date, filters.end_date, filters.school_approval_status, filters.company_approval_status]);

  const { data, isLoading } = useLeavesQuery(queryParams);

  const leaves = data?.data || [];
  const meta = data?.meta;

  React.useEffect(() => {
    if (meta) {
      setPaginationMeta(meta);
    }
  }, [meta, setPaginationMeta]);

  const getStatusBadge = (status?: string) => {
    if (status === "Approved") return <Badge variant="success"><CheckCircle2 size={12} className="mr-1 inline" /> Disetujui</Badge>;
    if (status === "Rejected") return <Badge variant="danger"><XCircle size={12} className="mr-1 inline" /> Ditolak</Badge>;
    return <Badge variant="warning"><Clock size={12} className="mr-1 inline" /> Menunggu</Badge>;
  };

  const getLeaveTypeStr = (type: string) => {
    const types: Record<string, string> = {
      Sick: "Sakit",
      Permission: "Izin",
      Emergency: "Keperluan Mendesak",
      HalfDay: "Setengah Hari",
      LateArrival: "Datang Terlambat",
      EarlyLeave: "Pulang Cepat",
      Compensation: "Kompensasi",
      Dispensation: "Dispensasi",
    };
    return types[type] || "Lainnya";
  };

  return (
    <div className="space-y-4">
      <TableFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
        fields={FILTER_FIELDS}
      />

      <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="w-auto">
              <TableRow>
                <TableHead className="w-16 text-center">No</TableHead>
                <TableHead className="w-auto">Tipe</TableHead>
                <TableHead className="w-auto">Rentang Tanggal</TableHead>
                <TableHead className="w-auto">Alasan</TableHead>
                <TableHead className="w-auto">Bukti</TableHead>
                <TableHead className="w-auto">Status Pembimbing</TableHead>
                <TableHead className="w-auto">Status Industri</TableHead>
                <TableHead className="text-center w-auto">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                    <p className="mt-2 text-sm text-text-muted">Memuat data izin...</p>
                  </TableCell>
                </TableRow>
              ) : leaves.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-text-muted">
                    Tidak ada data pengajuan izin/sakit.
                  </TableCell>
                </TableRow>
              ) : (
                leaves.map((leave: Leave, idx: number) => (
                  <TableRow key={leave.id}>
                    <TableCell className="text-center text-text-muted">
                      {(currentPage - 1) * perPage + idx + 1}
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-navy">{getLeaveTypeStr(leave.leave_type)}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="font-medium text-navy">{formatDate(leave.start_date)}</span>
                      <span className="text-text-muted mx-1">s/d</span>
                      <span className="font-medium text-navy">{formatDate(leave.end_date)}</span>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm max-w-50 truncate text-navy" title={leave.reason}>{leave.reason}</p>
                    </TableCell>
                    <TableCell>
                      {leave.attachment_url ? (
                        <a href={leave.attachment_url} target="_blank" rel="noreferrer" className="text-primary hover:underline text-sm flex items-center gap-1">
                          <FileText size={14} /> Lihat
                        </a>
                      ) : (
                        <span className="text-text-muted text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(leave.school_approval_status)}</TableCell>
                    <TableCell>{getStatusBadge(leave.company_approval_status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {onView && (
                          <Button variant="ghost" size="icon-sm" onClick={() => onView(leave)} className="p-1.5 text-text-muted hover:text-primary hover:bg-bg rounded transition-colors" title="Lihat Detail">
                            <Eye size={16} />
                          </Button>
                        )}
                        {onEdit && leave.school_approval_status !== "Approved" && leave.company_approval_status !== "Approved" && (
                          <Button variant="ghost" size="icon-sm" onClick={() => onEdit(leave)} className="p-1.5 text-text-muted hover:text-warning hover:bg-bg rounded transition-colors" title="Edit">
                            <Edit3 size={16} />
                          </Button>
                        )}
                        {onDelete && leave.school_approval_status === "Pending" && leave.company_approval_status === "Pending" && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => onDelete(leave)}
                            className="p-1.5 text-danger hover:bg-danger/10 rounded transition-colors"
                            title="Batalkan Pengajuan Izin"
                          >
                            <Trash2 size={16} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {!isLoading && leaves.length > 0 && (
          <TablePagination
            current_page={currentPage}
            last_page={meta?.last_page || 1}
            total={meta?.total || 0}
            per_page={perPage}
            dataCount={leaves.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
          />
        )}
      </div>
    </div>
  );
}
