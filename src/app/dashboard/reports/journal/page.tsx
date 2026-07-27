"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { 
  FileSpreadsheet, 
  Printer, 
  Search, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw,
  Info,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Download,
  Loader2,
  ShieldAlert
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { api } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import SearchInput from "@/components/ui/SearchInput";
import { toast } from "@/lib/toast";
import { JournalReportTableComponent } from "./_components/JournalReportTableComponent";
import { journalService, academicService, companyService } from "@/services";
import { Major, ClassModel, Company, PaginatedMeta, DailyReport } from "@/types";
import { usePagination } from "@/hooks";

export default function JournalReportPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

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
  const { currentPage: page, perPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [fetchError, setFetchError] = useState<string | null>(null);

  const isSuperAdmin = hasRole("Super Admin");
  const isCompanyType = user?.profile?.type === "Mitra Perusahaan";
  const isCompanyUser = isCompanyType;

  // canRead and canExport: use rekap-daily-reports for all roles
  const canRead = isSuperAdmin || hasPermission("rekap-daily-reports:read");
  const canExport = isSuperAdmin || hasPermission("rekap-daily-reports:export");

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Rekap Laporan Jurnal Harian");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  const [allClasses, setAllClasses] = useState<ClassModel[]>([]);
  const [isClassesLoading, setIsClassesLoading] = useState(true);

  const [allCompanies, setAllCompanies] = useState<Company[]>([]);
  const [isCompaniesLoading, setIsCompaniesLoading] = useState(true);

  const [reportResult, setReportResult] = useState<{ data: Record<string, unknown>[]; meta: PaginatedMeta }>({ data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isReportLoading, setIsReportLoading] = useState(true);

  // 1. Fetch static data (Majors, Classes, Companies)
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchStaticData = async () => {
      try {
        setIsMajorsLoading(true);
        setIsClassesLoading(true);
        setIsCompaniesLoading(true);

        const [majorsRes, classesRes, companiesRes] = await Promise.all([
          academicService.getMajors({ per_page: 10 }),
          academicService.getClasses({ per_page: 10 }),
          companyService.getCompanies({ per_page: 10 })
        ]);

        if (!isMounted) return;

        setAllMajors(majorsRes.data?.data || []);
        setAllClasses(classesRes.data?.data || []);
        setAllCompanies(companiesRes.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsMajorsLoading(false);
          setIsClassesLoading(false);
          setIsCompaniesLoading(false);
        }
      }
    };

    fetchStaticData();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  // 2. Fetch Daily Report List
  const fetchDailyReport = async () => {
    if (authLoading) return;
    try {
      setIsReportLoading(true);
      const params: Record<string, unknown> = {
        per_page: 10
      };
      if (page > 1) params.page = page;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (selectedStatus) params.report_status = selectedStatus;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await journalService.getJournalReport(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: 15, from: 1, to: fetchedData.length };

      setReportResult({ data: fetchedData as unknown as Record<string, unknown>[], meta });
    } catch (err: unknown) {
      console.error("Gagal mengambil rekap jurnal harian:", err);
      const axiosErr = err as { response?: { data?: { message?: string } }, message?: string };
      const errMsg = axiosErr.response?.data?.message || axiosErr.message || "Terjadi kesalahan pada server (HTTP 500).";
      setFetchError(`Gagal mengambil data laporan: ${errMsg}`);
      setReportResult({ data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyReport();
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, page, authLoading]);

  const rawReports = reportResult?.data || [];
  const pagination = reportResult?.meta || { current_page: 1, last_page: 1, total: 0 };

  const reports = useMemo(() => {
    let list = rawReports;
    if (selectedCompanyId) {
      list = list.filter((item: Record<string, unknown>) => {
        const placement = (item.internship_placement || item.placement || {}) as Record<string, unknown>;
        const cId = placement.company_id || (placement.company as Record<string, unknown>)?.id || (item.company as Record<string, unknown>)?.id;
        return String(cId) === selectedCompanyId;
      });
    }
    return list;
  }, [rawReports, selectedCompanyId]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedMajorId, selectedClassId, selectedStatus, debouncedSearch]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.last_page) {
      setPage(newPage);
    }
  };

  const [isExportingFormat, setIsExportingFormat] = useState<string | null>(null);

  const handleExportJournalBackend = async (format: "excel" | "pdf") => {
    try {
      setIsExportingFormat(format);
      toast.info(`Status ekspor ${format.toUpperCase()} sedang diproses...`);
      
      const params: Record<string, unknown> = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedStatus) params.report_status = selectedStatus;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const response = await journalService.getJournalReport(params);
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Rekap_Jurnal_${new Date().toISOString().split("T")[0]}.${format === "excel" ? "xlsx" : "pdf"}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Berkas rekapitulasi jurnal harian (${format.toUpperCase()}) berhasil diunduh.`);
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } }, message?: string };
      toast.error(axiosErr.response?.data?.message || axiosErr.message || "Gagal mengekspor data rekapitulasi jurnal harian.");
    } finally {
      setIsExportingFormat(null);
    }
  };

  const isLoading = authLoading;

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* CSS print overrides to format full print screen nicely */}
      <style jsx global>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }
          aside, nav, header, button, .no-print {
            display: none !important;
          }
          .print-full-width {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          table {
            border-collapse: collapse !important;
            width: 100% !important;
          }
          th, td {
            border: 1px solid #d4d4d8 !important;
            padding: 6px !important;
            font-size: 11px !important;
          }
        }
      `}</style>

      <PageHeader
        title="Rekap Jurnal Harian Siswa"
        subtitle="Laporan rekapitulasi massal aktivitas pekerjaan harian siswa magang."
        icon={FileText}
        action={
          canExport ? (
            <div className="flex items-center gap-2.5 self-start sm:self-auto no-print">
              <Button
                variant="solid"
                onClick={() => handleExportJournalBackend("excel")}
                disabled={isExportingFormat !== null}
                className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white border-none"
              >
                {isExportingFormat === "excel" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                Ekspor Excel
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExportJournalBackend("pdf")}
                disabled={isExportingFormat !== null}
                className="flex items-center gap-2"
              >
                {isExportingFormat === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                Ekspor PDF
              </Button>
            </div>
          ) : null
        }
      />

      {fetchError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 text-sm font-semibold flex items-center gap-2">
          <AlertCircle size={20} className="text-red-600 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* Info Warning Banner */}
      <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-lg flex items-start gap-3 print-full-width">
        <Info size={20} className="text-zinc-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-zinc-900">Catatan Batasan Akses Jurnal</h4>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Data pelaporan aktivitas pekerjaan harian ini bersifat rahasia. Hanya civitas sekolah terdaftar serta perwakilan instansi masing-masing yang berhak mengakses guna melakukan pengawasan pelaksanaan PKL.
          </p>
        </div>
      </div>

      {/* Filters Form Card */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm space-y-4 no-print">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-2">
          <Filter size={16} className="text-primary" />
          <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Filter Data Rekapitulasi Jurnal Harian
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Input
              label="Tanggal Awal"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <Input
              label="Tanggal Akhir"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div>
            <Select
              label="Kompetensi Keahlian (Jurusan)"
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId("");
              }}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...allMajors.map((m: Major) => ({ value: String(m.id), label: m.name }))
              ]}
            />
          </div>
          <div>
            <Select
              label="Rombel Kelas"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c: ClassModel) => ({ value: String(c.id), label: c.name }))
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
          <div>
            <Select
              label="Perusahaan Mitra DUDI"
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              options={[
                { value: "", label: "Semua Perusahaan" },
                ...allCompanies.map((c: Company) => ({ value: String(c.id), label: c.name }))
              ]}
            />
          </div>
          <Select
            label="Status Verifikasi Jurnal"
            id="filter_status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            options={[
              { value: "", label: "Semua Status" },
              { value: "Submitted", label: "Pending Validasi" },
              { value: "Approved", label: "Disetujui" },
              { value: "Revision", label: "Perlu Revisi" },
              { value: "Rejected", label: "Ditolak" }
            ]}
          />
        </div>
        
        <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Nama Siswa / Deskripsi Pekerjaan</label>
            <SearchInput
              placeholder="Cari berdasarkan kata kunci..."
              value={search}
              onChange={setSearch}
            />
        </div>
      </div>

      <div className="hidden print:block text-center space-y-2 pb-6 border-b border-zinc-200">
        <h1 className="text-xl font-bold uppercase tracking-tight">LAPORAN REKAPITULASI JURNAL HARIAN SISWA PKL</h1>
        <p className="text-sm text-zinc-600 font-semibold">
          Periode: {startDate ? startDate : "Awal"} s/d {endDate ? endDate : "Akhir"}
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-lg shadow-sm overflow-hidden print-full-width relative">
        {isReportLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}
        <div className="overflow-x-auto">
          <Table className="w-full border-collapse text-left text-sm md:text-base text-zinc-900">
            <TableHeader className="bg-zinc-50 border-b border-zinc-200">
              <TableRow>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">No</TableHead>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Siswa</TableHead>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Perusahaan</TableHead>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Tanggal Jurnal</TableHead>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Deskripsi Aktivitas Pekerjaan</TableHead>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-zinc-200">
              {reports.map((item: Record<string, unknown>, index: number) => {
                const placement = (item.internship_placement || item.placement || {}) as Record<string, unknown>;
                const student = (placement.student || item.student || {}) as Record<string, unknown>;
                const userObj = (student.user || {}) as Record<string, unknown>;
                const studentName = (userObj.full_name as string) || (student.full_name as string) || "-";
                const classObj = (student.class || {}) as Record<string, unknown>;
                const className = (classObj.name as string) || "-";
                const companyObj = (placement.company || item.company || {}) as Record<string, unknown>;
                const companyName = (companyObj.name as string) || "-";
                
                const formattedDate = item.report_date 
                  ? new Date(item.report_date as string).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    })
                  : "-";

                const statusConfig: Record<string, { label: string; variant: "warning" | "success" | "neutral" | "danger" }> = {
                  Submitted: { label: "Pending", variant: "warning" },
                  Approved: { label: "Disetujui", variant: "success" },
                  Revision: { label: "Revisi", variant: "neutral" },
                  Rejected: { label: "Ditolak", variant: "danger" }
                };
                const statusMeta = statusConfig[item.report_status as string] || { label: (item.report_status as string) || "-", variant: "neutral" };

                return (
                  <TableRow key={item.id ? String(item.id) : index} className="hover:bg-zinc-50/50 transition">
                    <TableCell className="px-5 py-4 text-sm font-semibold">{((page - 1) * 15) + index + 1}</TableCell>
                    <TableCell className="px-5 py-4">
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-zinc-950">
                          {studentName}
                        </div>
                        <div className="text-sm text-zinc-500 font-semibold">
                          {className}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-900">
                      {companyName}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-600">
                      {formattedDate}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-sm text-zinc-700 leading-relaxed max-w-sm whitespace-pre-wrap font-medium">
                      {(item.work_description as string) || (item.activity_summary as string) || "-"}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-center">
                      <Badge variant={statusMeta.variant}>
                        <span className="flex items-center gap-1">
                          {item.report_status === "Approved" && <CheckCircle2 size={12} />}
                          {item.report_status === "Submitted" && <Clock size={12} />}
                          {item.report_status === "Rejected" && <AlertCircle size={12} />}
                          {statusMeta.label}
                        </span>
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {reports.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-sm text-zinc-500 font-semibold">
                    Tidak ada data rekapitulasi jurnal harian yang terdeteksi.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <TablePagination
          current_page={page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={reports.length}
          onPageChange={handlePageChange}
          isLoading={isLoading}
        />
      </div>
    </div>
    </PermissionGate>
  );
}


