"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { 
  FileText, 
  RefreshCw,
  Info,
  Download,
  Loader2,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Major, ClassModel, Company, PaginatedMeta } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";
import { toast } from "@/lib/toast";
import Button from "@/components/ui/Button";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { journalService, academicService, companyService } from "@/services";
import { handleAsyncExport } from "@/lib/export";

export default function JournalReportPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  
  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();

  const canRead = hasPermission("rekap-daily-reports:read");
  const canExport = hasPermission("rekap-daily-reports:export");

  useEffect(() => {
    setHeaderTitle("Rekap Jurnal Harian Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [allClasses, setAllClasses] = useState<ClassModel[]>([]);
  const [allCompanies, setAllCompanies] = useState<Company[]>([]);

  const [reportResult, setReportResult] = useState<{ data: Record<string, unknown>[]; meta: PaginatedMeta }>({ 
    data: [], 
    meta: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } 
  });
  const [isReportLoading, setIsReportLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // 1. Fetch static dropdown dependencies
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchDependencies = async () => {
      try {
        const [majorsRes, classesRes, companiesRes] = await Promise.all([
          academicService.getMajors({ per_page: DEFAULT_PAGE_SIZE }).catch(() => ({ data: { data: [] } })),
          academicService.getClasses({ per_page: DEFAULT_PAGE_SIZE }).catch(() => ({ data: { data: [] } })),
          companyService.getCompanies({ per_page: DEFAULT_PAGE_SIZE }).catch(() => ({ data: { data: [] } }))
        ]);

        if (isMounted) {
          setAllMajors(majorsRes.data?.data || []);
          setAllClasses(classesRes.data?.data || []);
          setAllCompanies(companiesRes.data?.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat dependen filter:", err);
      }
    };

    fetchDependencies();
    return () => { isMounted = false; };
  }, [authLoading]);

  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const fetchJournalReport = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsReportLoading(true);
      const params: Record<string, unknown> = {
        page,
        per_page: perPage
      };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (selectedStatus) params.report_status = selectedStatus;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await journalService.getJournalReport(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setReportResult({ data: fetchedData as unknown as Record<string, unknown>[], meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error("Gagal mengambil laporan jurnal:", err);
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchJournalReport();
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, page, perPage, authLoading, canRead]);

  const handleExport = async (format: "excel" | "pdf") => {
    if (isExporting || !canExport) return;
    setIsExporting(true);
    try {
      const params: Record<string, unknown> = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (selectedStatus) params.report_status = selectedStatus;

      await handleAsyncExport({
        triggerExport: () => journalService.exportJournalReport(params),
        successMessage: `Berkas rekapitulasi jurnal (${format.toUpperCase()}) berhasil diunduh.`
      });
    } catch (err: unknown) {
      console.error("Export Gagal:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const reports = reportResult.data;
  const pagination = reportResult.meta;

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full pb-12">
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
        <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <SearchInput
              placeholder="Cari NIS / Nama siswa..."
              value={search}
              onChange={setSearch}
            />

            <Select
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId(""); // reset class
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

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-zinc-100">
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
                className="w-full text-zinc-600"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setSelectedMajorId("");
                  setSelectedClassId("");
                  setSelectedCompanyId("");
                  setSelectedStatus("");
                  setSearch("");
                  setPage(1);
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Reset Filter
              </Button>
            </div>
          </div>
        </div>

        {/* Report Table */}
        <div className="bg-white border border-zinc-200 rounded-lg shadow-xs overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Siswa</TableHead>
                <TableHead>Kelas & Jurusan</TableHead>
                <TableHead>Perusahaan / Industri</TableHead>
                <TableHead className="text-center">Total Jurnal</TableHead>
                <TableHead className="text-center">Disetujui</TableHead>
                <TableHead className="text-center">Menunggu</TableHead>
                <TableHead className="text-center">Ditolak</TableHead>
                <TableHead className="text-center">Status Rekap</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary mb-2" />
                    <p className="text-sm text-zinc-500">Memuat rekapitulasi jurnal...</p>
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12">
                    <Info className="h-8 w-8 mx-auto text-zinc-400 mb-2" />
                    <p className="font-semibold text-zinc-700">Tidak ada data rekapitulasi jurnal</p>
                    <p className="text-xs text-zinc-500">Coba ubah kriteria pencarian atau filter tanggal Anda.</p>
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row: Record<string, unknown>, idx: number) => {
                  const student = row.student as Record<string, unknown> | undefined;
                  const company = row.company as Record<string, unknown> | undefined;
                  const major = row.major as Record<string, unknown> | undefined;
                  const studentClass = row.class as Record<string, unknown> | undefined;

                  const approvedCount = Number(row.approved_count || row.disetujui || 0);
                  const pendingCount = Number(row.pending_count || row.menunggu || 0);
                  const rejectedCount = Number(row.rejected_count || row.ditolak || 0);
                  const totalReports = Number(row.total_reports || (approvedCount + pendingCount + rejectedCount));

                  return (
                    <TableRow key={String(row.id || idx)}>
                      <TableCell className="text-center font-medium text-zinc-500">
                        {(page - 1) * perPage + idx + 1}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-zinc-900">{String(student?.full_name || row.student_name || "Siswa")}</p>
                          <p className="text-xs text-zinc-500">NIS: {String(student?.student_number || row.nis || "-")}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm text-zinc-800 font-medium">{String(studentClass?.name || row.class_name || "-")}</p>
                          <p className="text-xs text-zinc-500">{String(major?.name || row.major_name || "-")}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-zinc-800">{String(company?.name || row.company_name || "-")}</p>
                      </TableCell>
                      <TableCell className="text-center font-semibold text-zinc-900">
                        {totalReports}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-emerald-600">
                        {approvedCount}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-amber-600">
                        {pendingCount}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-red-600">
                        {rejectedCount}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={approvedCount > 0 ? "success" : pendingCount > 0 ? "warning" : "neutral"}>
                          {approvedCount > 0 ? "Aktif Mengisi" : "Belum Mengisi"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Table Pagination */}
          {reports.length > 0 && (
            <TablePagination
              current_page={page}
              last_page={pagination.last_page || 1}
              per_page={perPage}
              total={pagination.total || reports.length}
              dataCount={reports.length}
              onPageChange={setPage}
              onPerPageChange={setPerPage}
            />
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
