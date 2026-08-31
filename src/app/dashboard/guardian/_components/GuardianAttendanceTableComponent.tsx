"use client";

import React, { useState, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import TableFilter, { FilterField } from "@/components/ui/TableFilter";
import { Loader2, Eye } from "lucide-react";
import { usePagination, useDebounce } from "@/hooks";
import { useAttendancesQuery } from "@/hooks/queries/useAttendanceQueries";
import { AttendanceRecord } from "@/types";
import GuardianAttendanceDetailModal from "./GuardianAttendanceDetailModal";

const FILTER_FIELDS: FilterField[] = [
  { type: "search", key: "search", label: "Pencarian", placeholder: "Cari berdasarkan nama siswa..." },
  { type: "date", key: "start_date", label: "Dari Tanggal" },
  { type: "date", key: "end_date", label: "Sampai Tanggal" },
];

export default function GuardianAttendanceTableComponent() {
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination();
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({ search: "", start_date: "", end_date: "" });

  const debouncedSearch = useDebounce(filters.search, 400);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    goToPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ search: "", start_date: "", end_date: "" });
    goToPage(1);
  };

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: perPage,
    search: debouncedSearch || undefined,
    start_date: filters.start_date || undefined,
    end_date: filters.end_date || undefined,
  }), [currentPage, perPage, debouncedSearch, filters.start_date, filters.end_date]);

  const { data: response, isLoading } = useAttendancesQuery(queryParams, true);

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

  const attendances = response?.data || [];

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
                <TableHead className="w-auto">Info Siswa</TableHead>
                <TableHead className="w-auto">Tanggal</TableHead>
                <TableHead className="w-auto">Check-In</TableHead>
                <TableHead className="w-auto">Check-Out</TableHead>
                <TableHead className="w-auto">Status</TableHead>
                <TableHead className="w-auto">Verifikasi</TableHead>
                <TableHead className="text-right w-auto">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center">
                    <div className="flex flex-col items-center justify-center text-text-muted">
                      <Loader2 className="h-6 w-6 animate-spin mb-2" />
                      <span>Memuat data...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : attendances.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-text-muted">
                    Belum ada data kehadiran.
                  </TableCell>
                </TableRow>
              ) : (
                attendances.map((record, idx: number) => (
                  <TableRow key={record.id}>
                    <TableCell className="text-center text-text-muted">
                      {(currentPage - 1) * perPage + idx + 1}
                    </TableCell>
                    <TableCell className="font-mono">
                      <h1 className="font-semibold text-navy">
                        {record.internship_placement?.student?.full_name ?? "-"}
                      </h1>
                      <p className="text-xs text-text-muted">
                        NIS: {record.internship_placement?.student?.student_number ?? "-"} | {record.internship_placement?.student?.class?.name ?? "-"}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {record.created_at ? new Date(record.created_at).toLocaleDateString("id-ID", { day: '2-digit', month: 'short', year: 'numeric' }) : "-"}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-teal">
                      {record.check_in_at ? new Date(record.check_in_at).toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' }) : "-"}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-amber">
                      {record.check_out_at ? new Date(record.check_out_at).toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' }) : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          record.attendance_status === "Present" ? "success" :
                          record.attendance_status === "Late" ? "warning" :
                          record.attendance_status === "Leave" ? "warning" :
                          record.attendance_status === "Absent" ? "danger" : "neutral"
                        }
                      >
                        {(() => {
                          const statusLabels: Record<string, string> = {
                            Present: "Hadir",
                            Late: "Terlambat",
                            Absent: "Alpa",
                            Leave: "Izin / Sakit",
                            Compensation: "Kompensasi",
                            Sick: "Sakit",
                            Permission: "Izin",
                            Emergency: "Keperluan Mendesak",
                            HalfDay: "Setengah Hari",
                            LateArrival: "Datang Terlambat",
                            EarlyLeave: "Pulang Cepat",
                            Dispensation: "Dispensasi",
                          };
                          return statusLabels[record.attendance_status] || record.attendance_status;
                        })()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          record.verification_status === "Approved" ? "success" :
                          record.verification_status === "Rejected" ? "danger" : "warning"
                        }
                      >
                        {record.verification_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon-sm" onClick={() => setSelectedRecord(record)}>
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
            dataCount={attendances.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        <GuardianAttendanceDetailModal
          isOpen={!!selectedRecord}
          onClose={() => setSelectedRecord(null)}
          attendance={selectedRecord}
        />
      </div>
    </div>
  );
}
