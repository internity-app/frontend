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
  Loader2
} from "lucide-react";
import { api } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import { handleAsyncExport } from "@/lib/exportUtils";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";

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
  const [page, setPage] = useState(1);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const canRead = hasRole("Super Admin") || hasPermission("rekap-daily-reports:read");
  const canCreate = hasRole("Super Admin") || hasPermission("rekap-daily-reports:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("rekap-daily-reports:update");
  const canDelete = hasRole("Super Admin") || hasPermission("rekap-daily-reports:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Rekap Laporan Jurnal Harian");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const isWaliKelas = hasRole("Wali Kelas");
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isPembimbing = hasRole("Pembimbing Sekolah");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const userCompanyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id || null;

  const assignmentError = useMemo(() => {
    if (isWaliKelas && !user?.profile?.class_name) return "Wali Kelas";
    if (isKaprog && !user?.profile?.major_name) return "Kaprog/Kaprodi";
    return "";
  }, [isWaliKelas, isKaprog, user]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allMajors, setAllMajors] = useState<any[]>([]);
  const [isMajorsLoading, setIsMajorsLoading] = useState(true);

  const [allClasses, setAllClasses] = useState<any[]>([]);
  const [isClassesLoading, setIsClassesLoading] = useState(true);

  const [allCompanies, setAllCompanies] = useState<any[]>([]);
  const [isCompaniesLoading, setIsCompaniesLoading] = useState(true);

  const [reportResult, setReportResult] = useState<any>({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } });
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
          api.get("/v1/school/majors", { params: { per_page: 10 } }),
          api.get("/v1/school/classes", { params: { per_page: 10 } }),
          api.get("/v1/school/companies", { params: { per_page: 10 } })
        ]);

        if (!isMounted) return;

        setAllMajors(majorsRes.data?.data?.data || majorsRes.data?.data || []);
        setAllClasses(classesRes.data?.data?.data || classesRes.data?.data || []);
        setAllCompanies(companiesRes.data?.data?.data || companiesRes.data?.data || []);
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

  // Auto-set and lock filters based on role
  useEffect(() => {
    if (authLoading) return;

    if (isCompanyUser && userCompanyId) {
      setSelectedCompanyId(String(userCompanyId));
    }

    if (isKaprog && allMajors.length > 0 && user?.profile?.major_name) {
      const kaprogMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);
      if (kaprogMajor) {
        setSelectedMajorId(String(kaprogMajor.id));
      }
    }

    if (isWaliKelas && allClasses.length > 0 && user?.profile?.class_name) {
      const wkClass = allClasses.find((c: any) => c.name === user?.profile?.class_name);
      if (wkClass) {
        setSelectedClassId(String(wkClass.id));
        if (wkClass.major?.id) {
          setSelectedMajorId(String(wkClass.major.id));
        }
      }
    }
  }, [allMajors, allClasses, user, isKaprog, isWaliKelas, isCompanyUser, userCompanyId, authLoading]);

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: any) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  // 2. Fetch Daily Report List
  const fetchDailyReport = async () => {
    if (authLoading || assignmentError) return;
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

      const res = await api.get("/v1/school/reports/daily-reports", { params });
      const resObj = res.data?.data || res.data || {};
      const data = Array.isArray(resObj) 
        ? resObj 
        : (Array.isArray(resObj.data) ? resObj.data : []);

      const meta = {
        current_page: resObj.current_page || resObj.meta?.current_page || 1,
        last_page: resObj.last_page || resObj.meta?.last_page || 1,
        total: typeof resObj.total === "number" ? resObj.total : (resObj.meta?.total || data.length || 0),
        per_page: resObj.per_page || resObj.meta?.per_page || 15
      };

      setReportResult({ data, meta });
    } catch (err: any) {
      console.error("Gagal mengambil rekap jurnal harian:", err);
      const errMsg = err?.response?.data?.message || err?.message || "Terjadi kesalahan pada server (HTTP 500).";
      setFetchError(`Gagal mengambil data laporan: ${errMsg}`);
      setReportResult({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } });
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyReport();
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, page, authLoading, assignmentError]);

  const rawReports = reportResult?.data || [];
  const pagination = reportResult?.meta || { current_page: 1, last_page: 1, total: 0 };

  // Client-side filtering as a robust safety net to ensure data conforms to permissions
  const reports = useMemo(() => {
    let list = rawReports;

    // 0. Filter by Company
    if (selectedCompanyId) {
      list = list.filter((item: any) => {
        const placement = item.internship_placement || item.placement || {};
        const cId = placement.company_id || placement.company?.id || item.company?.id;
        return String(cId) === selectedCompanyId;
      });
    }

    // 1. Filter for Pembimbing Sekolah (safety net: only see assigned students)
    if (isPembimbing) {
      const teacherId = user?.profile?.id;
      list = list.filter((item: any) => {
        const placement = item.internship_placement || item.placement || {};
        return (
          placement.school_supervisor_id === teacherId ||
          placement.school_supervisor?.id === teacherId
        );
      });
    }

    // 2. Filter for Kaprog (safety net: only see own major)
    if (isKaprog) {
      list = list.filter((item: any) => {
        const placement = item.internship_placement || item.placement || {};
        const studentMajorName = placement.student?.class?.major?.name || item.student?.class?.major?.name;
        return studentMajorName === user?.profile?.major_name;
      });
    }

    // 3. Filter for Wali Kelas (safety net: only see own class)
    if (isWaliKelas) {
      list = list.filter((item: any) => {
        const placement = item.internship_placement || item.placement || {};
        const studentClassName = placement.student?.class?.name || item.student?.class?.name;
        return studentClassName === user?.profile?.class_name;
      });
    }

    return list;
  }, [rawReports, user, isPembimbing, isKaprog, isWaliKelas]);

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
      const params: Record<string, any> = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedStatus) params.report_status = selectedStatus;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const response = await api.get("/v1/school/reports/daily-reports/export", { params });
      const downloadUrl = await handleAsyncExport(response, {
        onStatusChange: (status) => {
          showToast("Proses Ekspor", `Status ekspor ${format.toUpperCase()}: ${status}...`, "info");
        }
      });

      window.open(downloadUrl, "_blank");
      showToast("Ekspor Berhasil", `Berkas rekapitulasi jurnal harian (${format.toUpperCase()}) berhasil diunduh.`, "success");
    } catch (err: any) {
      console.error(err);
      showToast("Ekspor Gagal", err?.message || "Gagal mengekspor data rekapitulasi jurnal harian.", "error");
    } finally {
      setIsExportingFormat(null);
    }
  };

  const isLoading = authLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat profil...</span>
      </div>
    );
  }

  if (assignmentError) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="bg-white border border-zinc-200 p-8 rounded-lg shadow-sm text-center max-w-3xl mx-auto space-y-4">
          <AlertCircle size={48} className="text-zinc-400 mx-auto" />
          <h3 className="text-lg font-bold text-zinc-900">Akses Terbatas: Kelas/Jurusan Belum Ditetapkan</h3>
          <p className="text-sm text-zinc-500 leading-relaxed">
            Akun Anda terdaftar sebagai <span className="font-bold text-zinc-800">{assignmentError}</span>, namun sekolah belum menetapkan kelas atau jurusan yang Anda kelola pada profil Anda.
          </p>
          <p className="text-sm text-zinc-500">
            Silakan hubungi staf **Hubin** atau **Super Admin** untuk memperbarui data penugasan kelas/jurusan Anda di panel manajemen pengguna.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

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

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print-full-width">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <FileText size={24} className="text-zinc-500 shrink-0" />
            Rekap Jurnal Harian Siswa
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Laporan rekapitulasi massal aktivitas pekerjaan harian siswa magang.
          </p>
        </div>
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
      </div>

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
          {/* Rentang Tanggal Mulai */}
          <div>
            <Input
              label="Tanggal Awal"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {/* Rentang Tanggal Akhir */}
          <div>
            <Input
              label="Tanggal Akhir"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {/* Filter Jurusan */}
          <div>
            <Select
              label="Kompetensi Keahlian (Jurusan)"
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId(""); // Reset class
              }}
              disabled={isKaprog || isWaliKelas}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...allMajors.map((m: any) => ({ value: m.id.toString(), label: m.name }))
              ]}
            />
          </div>

          {/* Filter Kelas */}
          <div>
            <Select
              label="Rombel Kelas"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={isWaliKelas}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c: any) => ({ value: c.id.toString(), label: c.name }))
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
          {/* Filter Perusahaan */}
          <div>
            <Select
              label="Perusahaan Mitra DUDI"
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              disabled={isCompanyUser && !!userCompanyId}
              options={[
                { value: "", label: "Semua Perusahaan" },
                ...allCompanies.map((c: any) => ({ value: c.id.toString(), label: c.name }))
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
          {/* Status Jurnal */}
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

          {/* Input Pencarian */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Nama Siswa / Deskripsi Pekerjaan</label>
            <div className="relative">
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Cari berdasarkan kata kunci..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-zinc-200 rounded-lg text-sm md:text-base bg-white placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reports Print Header (Visible only when printing) */}
      <div className="hidden print:block text-center space-y-2 pb-6 border-b border-zinc-200">
        <h1 className="text-xl font-bold uppercase tracking-tight">LAPORAN REKAPITULASI JURNAL HARIAN SISWA PKL</h1>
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
          <table className="w-full border-collapse text-left text-sm md:text-base text-zinc-900">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">No</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Siswa</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Perusahaan</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Tanggal Jurnal</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Deskripsi Aktivitas Pekerjaan</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {reports.map((item: any, index: number) => {
                const placement = item.internship_placement || item.placement || {};
                const studentName = placement.student?.user?.full_name || item.student?.user?.full_name || "-";
                const className = placement.student?.class?.name || item.student?.class?.name || "-";
                const companyName = placement.company?.name || item.company?.name || "-";
                
                const formattedDate = item.report_date 
                  ? new Date(item.report_date).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    })
                  : "-";

                // Format status
                const statusConfig: any = {
                  Submitted: { label: "Pending", variant: "warning" },
                  Approved: { label: "Disetujui", variant: "success" },
                  Revision: { label: "Revisi", variant: "neutral" },
                  Rejected: { label: "Ditolak", variant: "danger" }
                };
                const statusMeta = statusConfig[item.report_status] || { label: item.report_status || "-", variant: "neutral" };

                return (
                  <tr key={item.id} className="hover:bg-zinc-50/50 transition">
                    <td className="px-5 py-4 text-sm font-semibold">{((page - 1) * 15) + index + 1}</td>
                    <td className="px-5 py-4">
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-zinc-950">
                          {studentName}
                        </div>
                        <div className="text-sm text-zinc-500 font-semibold">
                          {className}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-zinc-900">
                      {companyName}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-zinc-600">
                      {formattedDate}
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-700 leading-relaxed max-w-sm whitespace-pre-wrap font-medium">
                      {item.work_description || "-"}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <Badge variant={statusMeta.variant}>
                        <span className="flex items-center gap-1">
                          {item.report_status === "Approved" && <CheckCircle2 size={12} />}
                          {item.report_status === "Submitted" && <Clock size={12} />}
                          {item.report_status === "Rejected" && <AlertCircle size={12} />}
                          {statusMeta.label}
                        </span>
                      </Badge>
                    </td>
                  </tr>
                );
              })}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-sm text-zinc-500 font-semibold">
                    Tidak ada data rekapitulasi jurnal harian yang terdeteksi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {pagination.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-zinc-200 bg-white px-5 py-4 no-print">
            <div className="flex flex-1 justify-between sm:hidden">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
              >
                Sebelumnya
              </Button>
              <Button
                variant="outline"
                disabled={page >= pagination.last_page}
                onClick={() => handlePageChange(page + 1)}
              >
                Selanjutnya
              </Button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-zinc-700 font-semibold leading-relaxed">
                  Menampilkan halaman <span className="font-bold text-zinc-900">{page}</span> dari{" "}
                  <span className="font-bold text-zinc-900">{pagination.last_page}</span> (Total{" "}
                  <span className="font-bold text-zinc-900">{pagination.total}</span> data)
                </p>
              </div>
              <div>
                <nav className="isolate inline-flex -space-x-px rounded-md shadow-xs bg-white" aria-label="Pagination">
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page <= 1}
                    className="relative inline-flex items-center rounded-l-md px-2.5 py-2 text-zinc-400 border border-zinc-200 hover:bg-zinc-50 disabled:bg-zinc-50 disabled:text-zinc-300 transition cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      onClick={() => handlePageChange(pNum)}
                      className={`relative inline-flex items-center px-4 py-2 text-sm font-bold border border-zinc-200 cursor-pointer ${
                        pNum === page
                          ? "z-10 bg-primary border-primary text-white"
                          : "text-zinc-600 hover:bg-zinc-50 bg-white"
                      }`}
                    >
                      {pNum}
                    </button>
                  ))}
                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= pagination.last_page}
                    className="relative inline-flex items-center rounded-r-md px-2.5 py-2 text-zinc-400 border border-zinc-200 hover:bg-zinc-50 disabled:bg-zinc-50 disabled:text-zinc-300 transition cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


