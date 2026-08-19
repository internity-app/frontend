"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { academicService } from "@/services";

import { useAuthStore } from "@/stores/useAuthStore";

import { ClipboardList, Download, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ClassModel } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";

import Button from "@/components/ui/Button";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { attendanceService } from "@/services";
import { handleAsyncExport } from "@/lib/export";
import { useAttendanceReportQuery } from "@/hooks/queries/useReportQueries";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useCompaniesQuery } from "@/hooks/queries/useCompanyQueries";
import { AttendanceReport, QueryParams } from "@/types";

export default function AttendanceReportPage() {
  const { hasPermission } = useAuthStore();

  // Filter States
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterPeriodLabel, setFilterPeriodLabel] = useState("");

  const { data: periodsData } = useInternshipPeriodsQuery();
  const activePeriod = periodsData?.data?.find((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => p.is_active && p.academic_year?.is_active);
  const effectiveFilterPeriod = filterPeriod || (activePeriod ? String(activePeriod.id) : "");
  const effectiveFilterPeriodLabel = filterPeriodLabel || (activePeriod ? activePeriod.name : "");

  const fetchPeriodOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await academicService.getInternshipPeriods({ search: query, per_page, active_academic_year: 1 });
    const list = res.data?.data || [];
    return list.map((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => ({
      value: String(p.id),
      label: p.name,
    }));
  }, []);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("rekap-attendances:read");
  const canExport = hasPermission("rekap-attendances:export");


  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, debouncedSearch, effectiveFilterPeriod, setPage]);

  // TanStack Queries for Dropdowns
  const { data: majorsData } = useMajorsQuery({ per_page: 100 });
  const { data: classesData } = useClassesQuery({ per_page: 100 });
  const { data: companiesData } = useCompaniesQuery({ per_page: 100 });

  const allMajors = useMemo(() => majorsData?.data || [], [majorsData]);
  const allClasses = useMemo(() => classesData?.data || [], [classesData]);
  const allCompanies = useMemo(() => companiesData?.data || [], [companiesData]);

  const [isExporting, setIsExporting] = useState(false);

  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (startDate) p.start_date = startDate;
    if (endDate) p.end_date = endDate;
    if (selectedClassId) p.class_id = selectedClassId;
    if (selectedMajorId) p.major_id = selectedMajorId;
    if (selectedCompanyId) p.company_id = selectedCompanyId;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    return p;
  }, [page, perPage, startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, debouncedSearch, effectiveFilterPeriod]);

  // TanStack Query for Attendance Report
  const { data: queryResult, isLoading: isReportLoading } = useAttendanceReportQuery(queryParams, canRead);

  const reports: AttendanceReport[] = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const handleExport = async (format: "excel" | "pdf") => {
    if (isExporting || !canExport) return;
    setIsExporting(true);
    try {
      const params: QueryParams = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (effectiveFilterPeriod) params.internship_period_id = effectiveFilterPeriod;

      await handleAsyncExport({
        triggerExport: () => attendanceService.exportAttendanceReport(params),

      });
    } catch (err: unknown) {
      console.error("Export Gagal:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <PageHeader
          title="Rekap Kehadiran Siswa PKL"
          subtitle="Ringkasan rekapitulasi data kehadiran, izin, sakit, dan alfa siswa PKL secara terpusat."
          icon={ClipboardList}
          action={
            canExport && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleExport("excel")}
                  disabled={isExporting}
                >
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                  Ekspor Excel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExport("pdf")}
                  disabled={isExporting}
                >
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                  Ekspor PDF
                </Button>
              </div>
            )
          }
        />

        {/* Filter Card */}
        <div className="bg-white border border-border p-5 rounded-lg shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="w-full">
              <AsyncSelect
                placeholder="Periode PKL Aktif"
                value={effectiveFilterPeriod}
                initialLabel={effectiveFilterPeriodLabel}
                onChange={(val, opt) => {
                  setFilterPeriod(val);
                  setFilterPeriodLabel(opt?.label || "");
                }}
                fetchOptions={fetchPeriodOptions}
              />
            </div>
            <SearchInput
              placeholder="Cari NIS atau Nama siswa..."
              value={search}
              onChange={setSearch}
            />

            <Select
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId("");
              }}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...allMajors.map((m) => ({ value: String(m.id), label: m.name })),
              ]}
            />

            <Select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c) => ({ value: String(c.id), label: c.name })),
              ]}
            />

            <Select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              options={[
                { value: "", label: "Semua Perusahaan" },
                ...allCompanies.map((comp) => ({ value: String(comp.id), label: comp.name })),
              ]}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-border">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Tanggal Mulai</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Tanggal Selesai</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <Button
                variant="ghost"
                className="w-full text-text-muted cursor-pointer"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setSelectedMajorId("");
                  setSelectedClassId("");
                  setSelectedCompanyId("");
                  setSearch("");
                }}
              >
                Reset Filter
              </Button>
            </div>
          </div>
        </div>

        {/* Table & Pagination */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>SISWA & NIS</TableHead>
                <TableHead>KELAS / JURUSAN</TableHead>
                <TableHead>PERUSAHAAN DUDI</TableHead>
                <TableHead className="text-center">HADIR</TableHead>
                <TableHead className="text-center">TERLAMBAT</TableHead>
                <TableHead className="text-center">IZIN / SAKIT</TableHead>
                <TableHead className="text-center">ALPA</TableHead>
                <TableHead className="text-center">PERSENTASE</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-text-muted text-xs">
                    Memuat data rekapitulasi presensi...
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-text-muted text-xs">
                    Belum ada data rekapitulasi kehadiran.
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row, idx) => {
                  const studentName = row.student_name || "Siswa PKL";
                  const studentNis = row.nis || "-";
                  const className = row.class_name || "-";
                  const companyName = row.company_name || "-";
                  const present = row.attendance_summary?.present ?? 0;
                  const late = row.attendance_summary?.late ?? 0;
                  const sick = row.attendance_summary?.sick ?? 0;
                  const permission = row.attendance_summary?.permission ?? 0;
                  const leave = sick + permission;
                  const absent = row.attendance_summary?.alfa ?? 0;
                  const total = present + late + leave + absent + (row.attendance_summary?.dispensation ?? 0) + (row.attendance_summary?.compensation ?? 0);
                  const percentage = total > 0 ? ((present + late) / total * 100).toFixed(1) : "0.0";

                  return (
                    <TableRow key={(row.id as number) || idx}>
                      <TableCell className="text-center font-mono text-xs">{idx + 1 + (page - 1) * perPage}</TableCell>
                      <TableCell className="font-bold text-navy">
                        <div>
                          <span>{studentName}</span>
                          <span className="block text-xs font-mono font-normal text-text-muted">NIS: {studentNis}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-navy">{className}</TableCell>
                      <TableCell className="text-xs text-navy">{companyName}</TableCell>
                      <TableCell className="text-center font-bold text-teal text-xs">{present}</TableCell>
                      <TableCell className="text-center font-bold text-amber text-xs">{late}</TableCell>
                      <TableCell className="text-center font-bold text-blue text-xs">{leave}</TableCell>
                      <TableCell className="text-center font-bold text-danger text-xs">{absent}</TableCell>
                      <TableCell className="text-center text-xs">
                        <Badge variant={Number(percentage) >= 80 ? "success" : "warning"}>
                          {percentage}%
                        </Badge>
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
            isLoading={isReportLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
