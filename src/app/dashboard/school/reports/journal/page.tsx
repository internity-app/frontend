"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { academicService } from "@/services";

import { useAuthStore } from "@/stores/useAuthStore";

import { FileText, Download, Loader2 } from "lucide-react";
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
import { journalService } from "@/services";
import { handleAsyncExport } from "@/lib/export";
import { useJournalReportQuery } from "@/hooks/queries/useReportQueries";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useCompaniesQuery } from "@/hooks/queries/useCompanyQueries";
import { JournalReport, QueryParams } from "@/types";

export default function JournalReportPage() {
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
  const [selectedStatus, setSelectedStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("rekap-daily-reports:read");
  const canExport = hasPermission("rekap-daily-reports:export");


  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, effectiveFilterPeriod, setPage]);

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
    if (selectedStatus) p.report_status = selectedStatus;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    return p;
  }, [page, perPage, startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, effectiveFilterPeriod]);

  // TanStack Query for Journal Report
  const { data: queryResult, isLoading: isReportLoading } = useJournalReportQuery(queryParams, canRead);

  const reports: JournalReport[] = queryResult?.data || [];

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
      if (selectedStatus) params.report_status = selectedStatus;
      if (effectiveFilterPeriod) params.internship_period_id = effectiveFilterPeriod;

      await handleAsyncExport({
        triggerExport: () => journalService.exportJournalReport(params),

      });
    } catch (err: unknown) {
      console.error("Export Gagal:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return <Badge variant="success">Disetujui</Badge>;
      case "Revision":
        return <Badge variant="warning">Butuh Revisi</Badge>;
      case "Rejected":
        return <Badge variant="danger">Ditolak</Badge>;
      case "Submitted":
        return <Badge variant="neutral">Menunggu Validasi</Badge>;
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

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-border">
            <Select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status Jurnal" },
                { value: "Approved", label: "Disetujui" },
                { value: "Pending", label: "Menunggu Validasi" },
                { value: "Rejected", label: "Ditolak" },
              ]}
            />

            <div>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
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
                  setSelectedStatus("");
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
                <TableHead>SISWA & POSISI</TableHead>
                <TableHead>JURNAL & WAKTU</TableHead>
                <TableHead className="min-w-50">DESKRIPSI & HASIL</TableHead>
                <TableHead className="min-w-50">KENDALA & SOLUSI</TableHead>
                <TableHead>STATUS & VALIDASI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-text-muted text-xs">
                    Memuat data rekapitulasi jurnal...
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-text-muted text-xs">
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
                      <TableCell className="text-navy align-top pt-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-bold">{studentName}</span>
                          <span className="text-xs font-mono text-text-muted">NIS: {studentNis}</span>
                          <span className="text-xs text-text-muted">{className}</span>
                          <span className="text-xs font-semibold text-teal mt-1">{companyName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-navy align-top pt-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold text-xs">{reportDate}</span>
                          <span className="text-xs font-mono text-text-muted">
                            {startTime} - {endTime}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-navy align-top pt-4 max-w-xs">
                        <div className="flex flex-col gap-2">
                          <div>
                            <span className="block text-xs font-semibold text-text-muted mb-1">Kegiatan:</span>
                            <p className="text-xs line-clamp-3" title={workDesc}>{workDesc}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="block text-[10px] font-semibold text-text-muted">Alat/Bahan:</span>
                              <p className="text-[10px] text-text-muted line-clamp-2" title={tools}>{tools}</p>
                            </div>
                            <div>
                              <span className="block text-[10px] font-semibold text-text-muted">Keahlian:</span>
                              <p className="text-[10px] text-text-muted line-clamp-2" title={skills}>{skills}</p>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-navy align-top pt-4 max-w-xs">
                        <div className="flex flex-col gap-2">
                          <div>
                            <span className="block text-xs font-semibold text-text-muted mb-1">Kendala:</span>
                            <p className="text-xs line-clamp-2 text-danger" title={obstacles}>{obstacles}</p>
                          </div>
                          <div>
                            <span className="block text-xs font-semibold text-text-muted mb-1">Solusi:</span>
                            <p className="text-xs line-clamp-2 text-teal" title={solutions}>{solutions}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="align-top pt-4">
                        <div className="flex flex-col gap-2 items-start">
                          {getStatusBadge(status)}
                          {(status === "Approved" || status === "Rejected") && (
                            <div className="mt-1">
                              <span className="block text-[10px] text-text-muted">Oleh: {verifierName}</span>
                              <span className="block text-[10px] text-text-muted">{verifiedAt}</span>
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
