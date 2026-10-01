"use client";
import { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';

import { useAuthStore } from "@/stores/useAuthStore";
import { FileText, Download, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ClassModel, JournalReport, QueryParams } from "@/types";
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
import { useJournalReportQuery } from '@/hooks/queries/school/reportsQueries';
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';
import { useClassesQuery } from '@/hooks/queries/school/classesQueries';
import { useCompanyOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";
import { useExportJournalReportMutation } from '@/hooks/mutations/school/reportsMutations';

export default function JournalReportPage() {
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
  const [selectedStatus, setSelectedStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("rekap-daily-reports:read");
  const canExport = hasPermission("rekap-daily-reports:export");

  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, effectivePeriodId, setPage]);

  const { data: majorsData } = useMajorsQuery({ per_page: 50 });
  const { data: classesData } = useClassesQuery({ per_page: 50 });
  const fetchCompanyOptions = useCompanyOptionsFetcher();

  const allMajors = useMemo(() => majorsData?.data || [], [majorsData]);
  const allClasses = useMemo(() => classesData?.data || [], [classesData]);
  
  const exportMutation = useExportJournalReportMutation();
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
    if (selectedStatus) p.report_status = selectedStatus;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, effectivePeriodId]);

  const { data: queryResult, isLoading: isReportLoading } = useJournalReportQuery(queryParams, canRead);

  const reports: JournalReport[] = queryResult?.data || [];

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
      if (selectedStatus) params.report_status = selectedStatus;
      if (effectivePeriodId) params.internship_period_id = effectivePeriodId;

      await exportMutation.mutateAsync(params);
    } catch (err: unknown) {
      console.error("Export Gagal:", err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return <Badge variant="success">Disetujui</Badge>;
      case "Revision":
        return <Badge variant="warning">Revisi</Badge>;
      case "Rejected":
        return <Badge variant="danger">Ditolak</Badge>;
      case "Submitted":
      case "Pending":
        return <Badge variant="warning">Menunggu Validasi</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <PageHeader
          title="Rekap Jurnal Harian Siswa PKL"
          subtitle="Ringkasan rekapitulasi pengisian jurnal harian dan verifikasi kegiatan PKL siswa."
          icon={FileText}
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
          hasActiveFilters={Boolean(startDate || endDate || selectedMajorId || selectedClassId || selectedCompanyId || selectedStatus || search || selectedYearId || selectedPeriodId)}
          onReset={() => {
            setStartDate("");
            setEndDate("");
            setSelectedMajorId("");
            setSelectedClassId("");
            setSelectedCompanyId("");
            setSelectedStatus("");
            setSearch("");
            setSelectedYearId("");
            setSelectedPeriodId("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Pencarian</label>
              <SearchInput
                placeholder="Cari NIS atau Nama siswa..."
                value={search}
                onChange={setSearch}
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tahun Ajaran</label>
              <Select
                value={effectiveYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                options={yearOptions}
                disabled={isLoadingYears}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Periode PKL</label>
              <Select
                value={effectivePeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                options={periodOptions}
                disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
              />
            </div>

            <div>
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

            <div>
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

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Perusahaan Mitra</label>
              <AsyncSelect
                value={selectedCompanyId}
                onChange={(val) => setSelectedCompanyId(val)}
                fetchOptions={fetchCompanyOptions}
                placeholder="Semua Perusahaan"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Status Jurnal</label>
              <Select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                options={[
                  { value: "", label: "Semua Status Jurnal" },
                  { value: "Draft", label: "Draft" },
                  { value: "Submitted", label: "Menunggu Validasi" },
                  { value: "Approved", label: "Disetujui" },
                  { value: "Revision", label: "Revisi" },
                  { value: "Rejected", label: "Ditolak" },
                ]}
              />
            </div>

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
                <TableHead className="w-auto">SISWA & POSISI</TableHead>
                <TableHead className="w-auto">JURNAL & WAKTU</TableHead>
                <TableHead className="min-w-50">DESKRIPSI & HASIL</TableHead>
                <TableHead className="min-w-50">KENDALA & SOLUSI</TableHead>
                <TableHead className="w-auto">STATUS & VALIDASI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500 text-xs">
                    Memuat data rekapitulasi jurnal...
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500 text-xs">
                    Belum ada data rekapitulasi jurnal harian.
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row, idx) => {
                  const studentName = row.student_name || "Siswa PKL";
                  const studentNis = row.nis || "-";
                  const className = row.class_name || "-";
                  const companyName = row.company_name || "Tanpa Perusahaan";
                  
                  const reportDate = row.report_date || "-";
                  const startTime = row.start_time ? row.start_time.substring(0, 5) : "-";
                  const endTime = row.end_time ? row.end_time.substring(0, 5) : "-";
                  
                  const workDesc = row.work_description || "-";
                  const tools = row.tools || "-";
                  const skills = row.skills || "-";
                  
                  const obstacles = row.obstacles || "Tidak ada";
                  const solutions = row.solutions || "Tidak ada";
                  
                  const status = row.report_status || "Submitted";
                  const verifierName = row.verifier?.full_name || "-";
                  const verifiedAt = row.verified_at ? new Date(row.verified_at).toLocaleDateString("id-ID") : "-";

                  return (
                    <TableRow key={(row.id as number) || idx}>
                      <TableCell className="text-center font-mono text-xs align-top pt-4">{idx + 1 + (page - 1) * perPage}</TableCell>
                      <TableCell className="text-navy-internity align-top pt-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-bold">{studentName}</span>
                          <span className="text-xs font-mono text-slate-500">NIS: {studentNis}</span>
                          <span className="text-xs text-slate-500">{className}</span>
                          <span className="text-xs font-semibold text-teal-internity mt-1">{companyName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-navy-internity align-top pt-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold text-xs">{reportDate}</span>
                          <span className="text-xs font-mono text-slate-500">
                            {startTime} - {endTime}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-navy-internity align-top pt-4 max-w-xs">
                        <div className="flex flex-col gap-2">
                          <div>
                            <span className="block text-xs font-semibold text-slate-500 mb-1">Kegiatan:</span>
                            <p className="text-xs line-clamp-3" title={workDesc}>{workDesc}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="block text-xs font-semibold text-slate-500">Alat/Bahan:</span>
                              <p className="text-xs text-slate-500 line-clamp-2" title={tools}>{tools}</p>
                            </div>
                            <div>
                              <span className="block text-xs font-semibold text-slate-500">Keahlian:</span>
                              <p className="text-xs text-slate-500 line-clamp-2" title={skills}>{skills}</p>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-navy-internity align-top pt-4 max-w-xs">
                        <div className="flex flex-col gap-2">
                          <div>
                            <span className="block text-xs font-semibold text-slate-500 mb-1">Kendala:</span>
                            <p className="text-xs line-clamp-2 text-red-600" title={obstacles}>{obstacles}</p>
                          </div>
                          <div>
                            <span className="block text-xs font-semibold text-slate-500 mb-1">Solusi:</span>
                            <p className="text-xs line-clamp-2 text-teal-internity" title={solutions}>{solutions}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="align-top pt-4">
                        <div className="flex flex-col gap-2 items-start">
                          {getStatusBadge(status)}
                          {(status === "Approved" || status === "Rejected") && (
                            <div className="mt-1">
                              <span className="block text-xs text-slate-500">Oleh: {verifierName}</span>
                              <span className="block text-xs text-slate-500">{verifiedAt}</span>
                            </div>
                          )}
                        </div>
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
