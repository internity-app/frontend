"use client";

import { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useCompanyAttendanceReportQuery } from "@/hooks/queries/useCompanyQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { ClipboardList, RefreshCw } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { AttendanceReport, QueryParams } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";

export default function CompanyAttendanceReportPage() {
  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("validate-attendances:read");

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const debouncedSearch = useDebounce(search, 400);

  const {
    currentPage: page,
    perPage,
    total,
    lastPage,
    setPerPage,
    goToPage: setPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({
    academic_year_id: effectiveYearId || undefined,
    per_page: 50,
  });
  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const handleYearChange = (newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Semua Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Semua Periode PKL" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, debouncedSearch, effectiveYearId, effectivePeriodId, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (effectiveYearId) p.academic_year_id = effectiveYearId;
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    if (startDate) p.start_date = startDate;
    if (endDate) p.end_date = endDate;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, effectiveYearId, effectivePeriodId, startDate, endDate, debouncedSearch]);

  const {
    data: reportsQueryResult,
    isLoading: isLoadingReports,
    error: reportsError,
  } = useCompanyAttendanceReportQuery(queryParams, canRead);

  const reports: AttendanceReport[] = useMemo(
    () => reportsQueryResult?.data || [],
    [reportsQueryResult]
  );

  useEffect(() => {
    if (reportsQueryResult?.meta) {
      setPaginationMeta(reportsQueryResult.meta);
    }
  }, [reportsQueryResult, setPaginationMeta]);

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Laporan Kehadiran Siswa PKL"
          subtitle="Pantau ringkasan akumulasi kehadiran dan ketidakhadiran seluruh siswa PKL di perusahaan Anda."
          icon={ClipboardList}
        />

        {/* Filters Card */}
        <div className="bg-white border border-border p-4 rounded-sm shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-semibold text-text-muted mb-1 block">Tahun Ajaran</label>
              <Select
                value={effectiveYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                options={yearOptions}
                disabled={isLoadingYears}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted mb-1 block">Periode PKL</label>
              <Select
                value={effectivePeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                options={periodOptions}
                disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted mb-1 block">Dari Tanggal</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted mb-1 block">Sampai Tanggal</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="w-full sm:w-80">
              <SearchInput
                value={search}
                onChange={(val) => setSearch(val)}
                placeholder="Cari nama siswa atau NIS..."
              />
            </div>

            {(startDate || endDate || search || selectedYearId || selectedPeriodId) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setSearch("");
                  setSelectedYearId("");
                  setSelectedPeriodId("");
                }}
                className="text-xs text-text-muted hover:text-navy cursor-pointer font-medium"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Table Card */}
        <div className="overflow-hidden border border-border rounded-sm bg-white shadow-sm">
          <Table>
            <TableHeader className="w-auto">
              <TableRow>
                <TableHead className="w-12 text-center">NO</TableHead>
                <TableHead className="w-auto">SISWA & KELAS</TableHead>
                <TableHead className="w-20 text-center">HADIR</TableHead>
                <TableHead className="w-20 text-center">TERLAMBAT</TableHead>
                <TableHead className="w-20 text-center">SAKIT</TableHead>
                <TableHead className="w-20 text-center">IZIN</TableHead>
                <TableHead className="w-20 text-center">DISPENSASI</TableHead>
                <TableHead className="w-20 text-center">ALFA</TableHead>
                <TableHead className="w-24 text-center">TOTAL HADIR</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingReports ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-xs text-text-muted">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw size={16} className="animate-spin text-teal" />
                      <span>Memuat data laporan kehadiran...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : reportsError ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-danger text-xs font-medium">
                    Gagal memuat data laporan. Pastikan akun memiliki izin akses.
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-text-muted text-xs">
                    Tidak ada data laporan kehadiran siswa untuk filter yang dipilih.
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row: AttendanceReport, index: number) => {
                  const summary = row.attendance_summary || {
                    present: 0,
                    late: 0,
                    compensation: 0,
                    sick: 0,
                    permission: 0,
                    dispensation: 0,
                    alfa: 0,
                  };
                  const totalHadir = Number(summary.present || 0) + Number(summary.late || 0);

                  return (
                    <TableRow key={row.id || row.student_id || index} className="hover:bg-bg/50">
                      <TableCell className="text-center text-xs text-text-muted font-mono">
                        {(page - 1) * perPage + index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-navy">{row.student_name || "Siswa PKL"}</p>
                          <p className="text-[11px] text-text-muted font-mono">
                            NIS: {row.nis || "-"} • {row.class_name || "-"} ({row.major_name || "-"})
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-block px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200">
                          {summary.present ?? 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-block px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 font-bold text-xs border border-amber-200">
                          {summary.late ?? 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-block px-2 py-0.5 rounded-sm bg-blue-50 text-blue font-bold text-xs border border-blue/20">
                          {summary.sick ?? 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-block px-2 py-0.5 rounded-sm bg-purple-50 text-purple-700 font-bold text-xs border border-purple-200">
                          {summary.permission ?? 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-block px-2 py-0.5 rounded-sm bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200">
                          {summary.dispensation ?? 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-block px-2 py-0.5 rounded-sm bg-rose-50 text-danger font-bold text-xs border border-rose-200">
                          {summary.alfa ?? 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="font-bold text-xs text-navy font-mono">
                          {totalHadir} hari
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={reports.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoadingReports}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
