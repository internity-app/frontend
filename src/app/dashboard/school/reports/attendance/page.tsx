"use client";

import { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';

import { useAuthStore } from "@/stores/useAuthStore";
import { ClipboardList, Download, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ClassModel, AttendanceReport, QueryParams } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";

import Button from "@/components/ui/Button";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import FilterContainer from "@/components/ui/FilterContainer";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAttendanceReportQuery } from '@/hooks/queries/school/reportsQueries';
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';
import { useClassesQuery } from '@/hooks/queries/school/classesQueries';
import { useCompanyOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";
import { useExportAttendanceReportMutation } from '@/hooks/mutations/school/reportsMutations';

export default function AttendanceReportPage() {
  const { hasPermission } = useAuthStore();

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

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
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("rekap-attendances:read");
  const canExport = hasPermission("rekap-attendances:export");

  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, debouncedSearch, effectivePeriodId, setPage]);

  const { data: majorsData } = useMajorsQuery({ per_page: 50 });
  const { data: classesData } = useClassesQuery({ per_page: 50 });
  const fetchCompanyOptions = useCompanyOptionsFetcher();

  const allMajors = useMemo(() => majorsData?.data || [], [majorsData]);
  const allClasses = useMemo(() => classesData?.data || [], [classesData]);
  
  const exportMutation = useExportAttendanceReportMutation();
  const isExporting = exportMutation.isPending;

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
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, debouncedSearch, effectivePeriodId]);

  const { data: queryResult, isLoading: isReportLoading } = useAttendanceReportQuery(queryParams, canRead);

  const reports: AttendanceReport[] = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const handleExport = async (format: "excel" | "pdf") => {
    if (isExporting || !canExport) return;
    try {
      const params: QueryParams = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (effectivePeriodId) params.internship_period_id = effectivePeriodId;

      await exportMutation.mutateAsync(params);
    } catch (err: unknown) {
      console.error(err);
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

        <FilterContainer
          hasActiveFilters={Boolean(startDate || endDate || selectedMajorId || selectedClassId || selectedCompanyId || search || selectedYearId || selectedPeriodId)}
          onReset={() => {
            setStartDate("");
            setEndDate("");
            setSelectedMajorId("");
            setSelectedClassId("");
            setSelectedCompanyId("");
            setSearch("");
            setSelectedYearId("");
            setSelectedPeriodId("");
          }}
        >
          <div className="grid grid-cols-1 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Pencarian</label>
              <SearchInput
                placeholder="Cari NIS atau Nama siswa..."
                value={search}
                onChange={setSearch}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="w-full">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tahun Ajaran</label>
              <Select
                value={effectiveYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                options={yearOptions}
                disabled={isLoadingYears}
              />
            </div>
            <div className="w-full">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Periode PKL</label>
              <Select
                value={effectivePeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                options={periodOptions}
                disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="w-full">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Jurusan</label>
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
            </div>

            <div className="w-full">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Kelas</label>
              <Select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                options={[
                  { value: "", label: "Semua Kelas" },
                  ...filteredClassesList.map((c) => ({ value: String(c.id), label: c.name })),
                ]}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            <div className="w-full">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Perusahaan Mitra</label>
              <AsyncSelect
                value={selectedCompanyId}
                onChange={(val) => setSelectedCompanyId(val)}
                fetchOptions={fetchCompanyOptions}
                placeholder="Semua Perusahaan"
              />
            </div>
          </div>
            
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tanggal Mulai</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tanggal Selesai</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <Table>
            <TableHeader className="w-auto">
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead className="w-auto">SISWA & NIS</TableHead>
                <TableHead className="w-auto">KELAS / JURUSAN</TableHead>
                <TableHead className="w-auto">PENEMPATAN PKL</TableHead>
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
                  <TableCell colSpan={9} className="text-center py-8 text-slate-500 text-xs">
                    Memuat data rekapitulasi presensi...
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-slate-500 text-xs">
                    Belum ada data rekapitulasi kehadiran.
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row, idx) => {
                  const studentName = row.student_name;
                  const studentNis = row.nis;
                  const className = row.class_name;
                  const companyName = row.company_name;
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
                      <TableCell className="font-bold text-navy-internity">
                        <div>
                          <span>{studentName}</span>
                          <span className="block text-xs font-mono font-normal text-slate-500">NIS: {studentNis}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-navy-internity">{className}</TableCell>
                      <TableCell className="text-xs text-navy-internity">{companyName}</TableCell>
                      <TableCell className="text-center font-bold text-teal-internity text-xs">{present}</TableCell>
                      <TableCell className="text-center font-bold text-amber-500 text-xs">{late}</TableCell>
                      <TableCell className="text-center font-bold text-blue-700 text-xs">{leave}</TableCell>
                      <TableCell className="text-center font-bold text-red-600 text-xs">{absent}</TableCell>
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
