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
  CheckCircle,
  Clock,
  AlertCircle,
  Download,
  Loader2,
  ShieldAlert
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { api } from "@/lib/api";
import { Major, ClassModel, Company, Student, User, PaginatedMeta } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";
import { toast } from "@/lib/toast";
import Button from "@/components/ui/Button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import SearchInput from "@/components/ui/SearchInput";
import PermissionGate from "@/components/auth/PermissionGate";
import { AttendanceReportTableComponent } from "./_components/AttendanceReportTableComponent";
import { attendanceService, academicService, companyService } from "@/services";

export default function AttendanceReportPage() {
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
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  
  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPaginationMeta, goToPage: setPage } = usePagination();

  const isSuperAdmin = hasRole("Super Admin");
  const isCompanyType = user?.profile?.type === "Mitra Perusahaan";

  const canRead = isSuperAdmin || hasPermission("rekap-attendances:read");
  const canExport = isSuperAdmin || hasPermission("rekap-attendances:export");

  useEffect(() => {
    setHeaderTitle("Rekap Kehadiran Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  const [allClasses, setAllClasses] = useState<ClassModel[]>([]);
  const [isClassesLoading, setIsClassesLoading] = useState(true);

  const [allCompanies, setAllCompanies] = useState<Company[]>([]);
  const [isCompaniesLoading, setIsCompaniesLoading] = useState(true);

  const [reportResult, setReportResult] = useState<{ data: Record<string, unknown>[]; meta: PaginatedMeta }>({ data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isReportLoading, setIsReportLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchStaticData = async () => {
      try {
        setIsMajorsLoading(true);
        setIsClassesLoading(true);
        setIsCompaniesLoading(true);

        const [majorsRes, classesRes, companiesRes] = await Promise.all([
          academicService.getMajors({ per_page: 100 }),
          academicService.getClasses({ per_page: 100 }),
          companyService.getCompanies({ per_page: 100 })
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

  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const fetchAttendanceReport = async () => {
    if (authLoading) return;
    try {
      setIsReportLoading(true);
      const params: Record<string, unknown> = {
        page,
        per_page: 10
      };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const endpoint = isCompanyType ? "/v1/company/reports/attendances" : "/v1/school/reports/attendances";
      const res = await attendanceService.getAttendanceReport(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: 15, from: 1, to: fetchedData.length };
      setReportResult({ data: fetchedData, meta });
    } catch (err: unknown) {
      console.error("Gagal mengambil laporan kehadiran:", err);
      const axiosErr = err as { response?: { data?: { message?: string } }, message?: string };
      const errMsg = axiosErr.response?.data?.message || axiosErr.message || "Terjadi kesalahan pada server (HTTP 500).";
      setFetchError(`Gagal mengambil data presensi: ${errMsg}`);
      setReportResult({ data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceReport();
  }, [startDate, endDate, selectedClassId, selectedMajorId, debouncedSearch, page, authLoading]);

  const reports = reportResult?.data || [];
  const pagination = reportResult?.meta || { current_page: 1, last_page: 1, total: 0 };

  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedMajorId, selectedClassId, selectedCompanyId, debouncedSearch]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.last_page) {
      setPage(newPage);
    }
  };

  const [isExportingFormat, setIsExportingFormat] = useState<string | null>(null);

  const handleExportAttendance = async (format: "excel" | "pdf") => {
    try {
      setIsExportingFormat(format);
      toast.info(`Status ekspor ${format.toUpperCase()} sedang diproses...`);

      const params: Record<string, unknown> = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const response = await attendanceService.getAttendanceReport(params);
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Rekap_Kehadiran_${new Date().toISOString().split("T")[0]}.${format === "excel" ? "xlsx" : "pdf"}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Berkas rekapitulasi kehadiran (${format.toUpperCase()}) berhasil diunduh.`);
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } }, message?: string };
      toast.error(axiosErr.response?.data?.message || axiosErr.message || "Gagal mengekspor data rekapitulasi kehadiran.");
    } finally {
      setIsExportingFormat(null);
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      <style jsx global>{`
        @media print {
          body { background: white !important; color: black !important; }
          aside, nav, header, button, .no-print { display: none !important; }
          .print-full-width { width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 !important; border: none !important; box-shadow: none !important; }
          table { border-collapse: collapse !important; width: 100% !important; }
          th, td { border: 1px solid #d4d4d8 !important; padding: 6px !important; font-size: 11px !important; }
        }
      `}</style>

      <PageHeader
        title="Rekapitulasi Kehadiran Siswa"
        subtitle="Laporan kumulatif persentase kehadiran absensi geofencing siswa magang."
        icon={Printer}
        action={
          canExport ? (
            <div className="flex items-center gap-2.5 self-start sm:self-auto no-print">
              <Button
                variant="solid"
                onClick={() => handleExportAttendance("excel")}
                disabled={isExportingFormat !== null}
                className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white border-none"
              >
                {isExportingFormat === "excel" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                Ekspor Excel
              </Button>

              <Button
                variant="outline"
                onClick={() => handleExportAttendance("pdf")}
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

      <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-lg flex items-start gap-3 print-full-width">
        <Info size={20} className="text-zinc-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-zinc-900">Catatan Batasan Akses Kehadiran</h4>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Data rekapitulasi kehadiran ini bersifat rahasia dan dibatasi. Hanya civitas sekolah terdaftar serta perwakilan instansi masing-masing yang berhak mengakses guna memantau ketertiban jam kerja siswa.
          </p>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm space-y-4 no-print">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-2">
          <Filter size={16} className="text-primary" />
          <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Filter Data Rekapitulasi Kehadiran
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Input label="Tanggal Awal" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <Input label="Tanggal Akhir" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div>
            <Select
              label="Kompetensi Keahlian (Jurusan)"
              value={selectedMajorId}
              onChange={(e) => { setSelectedMajorId(e.target.value); setSelectedClassId(""); }}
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
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Nama Siswa</label>
            <SearchInput
              placeholder="Cari siswa berdasarkan nama..."
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>
      </div>

      {/* Reports Print Header (Visible only when printing) */}
      <div className="hidden print:block text-center space-y-2 pb-6 border-b border-zinc-200">
        <h1 className="text-xl font-bold uppercase tracking-tight">LAPORAN REKAPITULASI KEHADIRAN SISWA PKL</h1>
        <p className="text-sm text-zinc-600 font-semibold">
          Periode: {startDate ? startDate : "Awal"} s/d {endDate ? endDate : "Akhir"}
        </p>
      </div>

      {/* Main Table Card */}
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
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Pembimbing</TableHead>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Instansi DUDI</TableHead>
                <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Hadir</TableHead>
                <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Telat</TableHead>
                <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Sakit</TableHead>
                <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Izin</TableHead>
                <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Disp</TableHead>
                <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Alfa</TableHead>
                <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Rasio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-zinc-200">
              {reports.map((item: Record<string, unknown>, index: number) => {
                const summary = (item.attendance_summary || {}) as Record<string, number>;
                const student = item.student as Student | undefined;
                const company = item.company as Company | undefined;
                const supervisor = item.school_supervisor as User | undefined;
                const presentVal = (summary.present ?? item.present_count ?? 0) as number;
                const lateVal = (summary.late ?? item.late_count ?? 0) as number;
                const sickVal = (summary.sick ?? item.sick_count ?? 0) as number;
                const permissionVal = (summary.permission ?? item.permission_count ?? 0) as number;
                const dispensationVal = (summary.dispensation ?? item.dispensation_count ?? 0) as number;
                const alfaVal = (summary.alfa ?? item.alfa_count ?? 0) as number;

                const presentTotal = presentVal + lateVal;
                const grandTotal = presentTotal + sickVal + permissionVal + dispensationVal + alfaVal;
                const percentage = grandTotal > 0 ? Math.round((presentTotal / grandTotal) * 100) : 100;

                return (
                  <TableRow key={item.id as number | string ?? index} className="hover:bg-zinc-50/50 transition">
                    <TableCell className="px-5 py-4 text-sm font-semibold">{((page - 1) * 15) + index + 1}</TableCell>
                    <TableCell className="px-5 py-4">
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-zinc-950">
                          {(item.student_name as string) ?? student?.user?.full_name ?? "-"}
                        </div>
                        <div className="text-sm text-zinc-500 font-semibold">
                          {(item.class_name as string) ?? student?.class?.name ?? "-"} • {(item.major_name as string) ?? student?.class?.major?.name ?? "-"}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-600">
                      {(item.school_supervisor_name as string) ?? supervisor?.full_name ?? "-"}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-900">
                      {(item.company_name as string) ?? company?.name ?? "-"}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-sm font-bold text-center text-emerald-600">
                      {presentVal}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-sm font-bold text-center text-amber-600">
                      {lateVal}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                      {sickVal}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                      {permissionVal}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                      {dispensationVal}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-sm font-bold text-center text-red-600">
                      {alfaVal}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-center">
                      <Badge variant={percentage >= 90 ? "success" : percentage >= 75 ? "warning" : "danger"}>
                        {percentage}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {reports.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-10 text-sm text-zinc-500 font-semibold">
                    Tidak ada data rekapitulasi kehadiran yang terdeteksi.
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
          isLoading={authLoading}
        />
      </div>
    </div>
    </PermissionGate>
  );
}


