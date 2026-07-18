"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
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
  AlertCircle
} from "lucide-react";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useAttendanceReportQuery } from "@/hooks/queries/useReportQueries";
import { useAllMajorsQuery, useAllClassesQuery, useAllCompaniesQuery } from "@/hooks/queries/useClassQueries";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";

export default function AttendanceReportPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const isAuthorized = !authLoading && (
    hasRole("Super Admin") || 
    hasRole("Hubin") || 
    hasRole("Kaprog/Kaprodi") || 
    hasRole("Wali Kelas") || 
    hasRole("Pembimbing Sekolah") || 
    hasPermission("rekap-attendances:read")
  );

  // Guard access
  useEffect(() => {
    if (!authLoading && !isAuthorized) {
      router.push("/dashboard");
    }
  }, [authLoading, isAuthorized, router]);

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Rekap Kehadiran Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Fetch static data (Majors, Classes, Companies) using TanStack Query
  const { data: allMajors = [], isLoading: isMajorsLoading } = useAllMajorsQuery(!authLoading);
  const { data: allClassesResult, isLoading: isClassesLoading } = useAllClassesQuery(!authLoading);
  const { data: allCompanies = [], isLoading: isCompaniesLoading } = useAllCompaniesQuery(!authLoading);

  const allClasses = allClassesResult?.data || allClassesResult || [];

  const isWaliKelas = hasRole("Wali Kelas");
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isPembimbing = hasRole("Pembimbing Sekolah");

  const assignmentError = useMemo(() => {
    if (isWaliKelas && !user?.profile?.class_name) return "Wali Kelas";
    if (isKaprog && !user?.profile?.major_name) return "Kaprog/Kaprodi";
    return "";
  }, [isWaliKelas, isKaprog, user]);

  // Auto-set and lock filters based on role
  useEffect(() => {
    if (authLoading) return;

    if (isKaprog && allMajors.length > 0 && user?.profile?.major_name) {
      const kaprogMajor = allMajors.find((m: any) => m.name === user.profile.major_name);
      if (kaprogMajor) {
        setSelectedMajorId(String(kaprogMajor.id));
      }
    }

    if (isWaliKelas && allClasses.length > 0 && user?.profile?.class_name) {
      const wkClass = allClasses.find((c: any) => c.name === user.profile.class_name);
      if (wkClass) {
        setSelectedClassId(String(wkClass.id));
        if (wkClass.major?.id) {
          setSelectedMajorId(String(wkClass.major.id));
        }
      }
    }
  }, [allMajors, allClasses, user, isKaprog, isWaliKelas, authLoading]);

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: any) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  // Fetch Attendance Report using TanStack Query
  const apiFilters = useMemo(() => {
    const filters: any = {};
    if (startDate) filters.start_date = startDate;
    if (endDate) filters.end_date = endDate;
    if (selectedClassId) filters.class_id = selectedClassId;
    if (selectedMajorId) filters.major_id = selectedMajorId;
    if (debouncedSearch.trim()) filters.search = debouncedSearch.trim();
    return filters;
  }, [startDate, endDate, selectedClassId, selectedMajorId, debouncedSearch]);

  const { 
    data: reportResult = { data: [], meta: { current_page: 1, last_page: 1, total: 0 } }, 
    isLoading: isReportLoading, 
    refetch 
  } = useAttendanceReportQuery(
    apiFilters,
    page,
    15,
    !authLoading && !assignmentError
  );

  const rawReports = reportResult?.data || [];
  const pagination = reportResult?.meta || { current_page: 1, last_page: 1, total: 0 };

  // Client-side filtering as a robust safety net to ensure data conforms to permissions
  const reports = useMemo(() => {
    let list = rawReports;

    // 1. Filter by Company
    if (selectedCompanyId) {
      list = list.filter((item: any) => String(item.company?.id) === selectedCompanyId);
    }

    // 2. Filter for Pembimbing Sekolah (safety net: only see assigned students)
    if (isPembimbing) {
      const teacherId = user?.profile?.id;
      list = list.filter((item: any) => 
        item.school_supervisor_id === teacherId || 
        item.school_supervisor?.id === teacherId
      );
    }

    // 3. Filter for Kaprog (safety net: only see own major)
    if (isKaprog) {
      list = list.filter((item: any) => 
        item.student?.class?.major?.name === user?.profile?.major_name
      );
    }

    // 4. Filter for Wali Kelas (safety net: only see own class)
    if (isWaliKelas) {
      list = list.filter((item: any) => 
        item.student?.class?.name === user?.profile?.class_name
      );
    }

    return list;
  }, [rawReports, selectedCompanyId, user, isPembimbing, isKaprog, isWaliKelas]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedMajorId, selectedClassId, selectedCompanyId, debouncedSearch]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.last_page) {
      setPage(newPage);
    }
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    if (reports.length === 0) {
      showToast("Ekspor Gagal", "Tidak ada data rekap untuk diekspor.", "error");
      return;
    }

    // Define columns
    const headers = [
      "Nama Siswa",
      "Kelas",
      "Kompetensi Keahlian (Jurusan)",
      "Guru Pembimbing",
      "Perusahaan Mitra DUDI",
      "Hadir",
      "Terlambat",
      "Sakit",
      "Izin",
      "Dispensasi",
      "Alfa",
      "Rasio Kehadiran (%)"
    ];

    const rows = reports.map((item: any) => {
      const present = (item.present_count || 0) + (item.late_count || 0);
      const total = present + (item.sick_count || 0) + (item.permission_count || 0) + (item.dispensation_count || 0) + (item.alfa_count || 0);
      const percentage = total > 0 ? Math.round((present / total) * 100) : 100;

      return [
        item.student?.user?.full_name || "-",
        item.student?.class?.name || "-",
        item.student?.class?.major?.name || "-",
        item.school_supervisor?.user?.full_name || "-",
        item.company?.name || "-",
        item.present_count || 0,
        item.late_count || 0,
        item.sick_count || 0,
        item.permission_count || 0,
        item.dispensation_count || 0,
        item.alfa_count || 0,
        `${percentage}%`
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map((e: any[]) => e.map((val: any) => `"${String(val).replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Rekap_Kehadiran_Siswa_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast("Ekspor Sukses", "Berkas rekapitulasi kehadiran (.csv) berhasil diunduh.", "success");
  };

  // Print Handler
  const handlePrint = () => {
    window.print();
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

      {/* SubpageHeader & Export Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-zinc-200 p-5 rounded-lg shadow-sm print-full-width">
        <div className="space-y-1">
          <h2 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Printer size={24} className="text-primary" />
            Rekapitulasi Kehadiran Siswa
          </h2>
          <p className="text-sm text-zinc-500 leading-normal">
            Laporan kumulatif persentase kehadiran absensi geofencing siswa magang.
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto no-print">
          <Button
            variant="outline"
            onClick={handlePrint}
            className="flex items-center gap-2"
          >
            <Printer size={16} />
            Cetak PDF
          </Button>
          <Button
            variant="solid"
            onClick={handleExportCSV}
            className="flex items-center gap-2"
          >
            <FileSpreadsheet size={16} />
            Ekspor Excel
          </Button>
        </div>
      </div>

      {/* Info Warning Banner */}
      <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-lg flex items-start gap-3 print-full-width">
        <Info size={20} className="text-zinc-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-zinc-900">Catatan Batasan Akses Kehadiran</h4>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Data rekapitulasi kehadiran ini bersifat rahasia dan dibatasi. Hanya civitas sekolah terdaftar serta perwakilan instansi masing-masing yang berhak mengakses guna memantau ketertiban jam kerja siswa.
          </p>
        </div>
      </div>

      {/* Filters Form Card */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm space-y-4 no-print">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-2">
          <Filter size={16} className="text-primary" />
          <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Filter Data Rekapitulasi Kehadiran
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Rentang Tanggal Mulai */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700 flex items-center gap-1"><Calendar size={14} /> Tanggal Awal</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
            />
          </div>

          {/* Rentang Tanggal Akhir */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Tanggal Akhir</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
            />
          </div>

          {/* Filter Jurusan */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Kompetensi Keahlian (Jurusan)</label>
            <select
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId(""); // Reset class
              }}
              disabled={isKaprog || isWaliKelas}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer disabled:bg-zinc-50 disabled:text-zinc-400 disabled:cursor-not-allowed font-semibold"
            >
              <option value="">Semua Jurusan</option>
              {allMajors.map((m: any) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          {/* Filter Kelas */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Rombel Kelas</label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={isWaliKelas}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer disabled:bg-zinc-50 disabled:text-zinc-400 disabled:cursor-not-allowed font-semibold"
            >
              <option value="">Semua Kelas</option>
              {filteredClassesList.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
          {/* Filter Perusahaan */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Perusahaan Mitra DUDI</label>
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">Semua Perusahaan</option>
              {allCompanies.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Input Pencarian */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-700">Nama Siswa</label>
            <div className="relative">
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Cari siswa berdasarkan nama..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-zinc-200 pl-10 pr-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
              />
            </div>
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
          <table className="w-full border-collapse text-left text-sm md:text-base text-zinc-900">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">No</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Siswa</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Pembimbing</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Instansi DUDI</th>
                <th className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Hadir</th>
                <th className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Telat</th>
                <th className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Sakit</th>
                <th className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Izin</th>
                <th className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Disp</th>
                <th className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Alfa</th>
                <th className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Rasio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {reports.map((item: any, index: number) => {
                const present = (item.present_count || 0) + (item.late_count || 0);
                const total = present + (item.sick_count || 0) + (item.permission_count || 0) + (item.dispensation_count || 0) + (item.alfa_count || 0);
                const percentage = total > 0 ? Math.round((present / total) * 100) : 100;

                return (
                  <tr key={item.id} className="hover:bg-zinc-50/50 transition">
                    <td className="px-5 py-4 text-sm font-semibold">{((page - 1) * 15) + index + 1}</td>
                    <td className="px-5 py-4">
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-zinc-950">
                          {item.student?.user?.full_name || "-"}
                        </div>
                        <div className="text-sm text-zinc-500 font-semibold">
                          {item.student?.class?.name || "-"} • {item.student?.class?.major?.name || "-"}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-zinc-600">
                      {item.school_supervisor?.user?.full_name || "-"}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-zinc-900">
                      {item.company?.name || "-"}
                    </td>
                    <td className="px-3 py-4 text-sm font-bold text-center text-emerald-600">
                      {item.present_count || 0}
                    </td>
                    <td className="px-3 py-4 text-sm font-bold text-center text-amber-600">
                      {item.late_count || 0}
                    </td>
                    <td className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                      {item.sick_count || 0}
                    </td>
                    <td className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                      {item.permission_count || 0}
                    </td>
                    <td className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                      {item.dispensation_count || 0}
                    </td>
                    <td className="px-3 py-4 text-sm font-bold text-center text-red-600">
                      {item.alfa_count || 0}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <Badge variant={percentage >= 90 ? "success" : percentage >= 75 ? "warning" : "danger"}>
                        {percentage}%
                      </Badge>
                    </td>
                  </tr>
                );
              })}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={11} className="text-center py-10 text-sm text-zinc-500 font-semibold">
                    Tidak ada data rekapitulasi kehadiran yang terdeteksi.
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
