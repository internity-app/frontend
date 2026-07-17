"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { 
  useAcademicYearsQuery, 
  useInternshipPeriodsQuery, 
  useAllAcademicYearsQuery, 
  useAllInternshipPeriodsQuery 
} from "@/hooks/queries/useAcademicQueries";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
import { 
  Calendar, 
  CalendarCheck2, 
  Database, 
  Users, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Save, 
  Info,
  Clock,
  PlusCircle,
  X,
  Eye
} from "lucide-react";

export default function AcademicYearPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Tab State: "year" (Tahun Ajaran) atau "period" (Periode PKL)
  const [activeTab, setActiveTab] = useState<"year" | "period">("year");

  // Detail Modal State
  const [selectedDetail, setSelectedDetail] = useState<{ type: "year" | "period"; data: any } | null>(null);

  // ==========================================
  //  Tahun Ajaran Page & Filter States
  // ==========================================
  const [yearsPage, setYearsPage] = useState(1);
  const [yearsSearch, setYearsSearch] = useState("");
  const yearsDebouncedSearch = useDebounce(yearsSearch, 400);

  // Modal States untuk Tahun Ajaran
  const [isYearModalOpen, setIsYearModalOpen] = useState(false);
  const [editingYearId, setEditingYearId] = useState<number | null>(null);
  const [yearName, setYearName] = useState("");
  const [yearIsActive, setYearIsActive] = useState(false);
  const [isYearsSaving, setIsYearsSaving] = useState(false);

  // ==========================================
  //  Periode PKL Page & Filter States
  // ==========================================
  const [periodsPage, setPeriodsPage] = useState(1);
  const [periodsSearch, setPeriodsSearch] = useState("");
  const periodsDebouncedSearch = useDebounce(periodsSearch, 400);

  // General States
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    showCancel: false,
    onConfirm: () => {}
  });

  // Reset to page 1 on search change
  useEffect(() => {
    setYearsPage(1);
  }, [yearsDebouncedSearch]);

  useEffect(() => {
    setPeriodsPage(1);
  }, [periodsDebouncedSearch]);

  // Cek otorisasi baca halaman
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("academic-years:read");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Master Periode & Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  TANSTACK QUERY INTEGRATION (SERVER STATE)
  // ==========================================

  // 1. Query Data Tahun Ajaran (Paginated + Searched)
  const { 
    data: yearsResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isYearsLoading 
  } = useAcademicYearsQuery(yearsPage, yearsDebouncedSearch, !authLoading);

  // 2. Query Data Periode PKL (Paginated + Searched)
  const { 
    data: periodsResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isPeriodsLoading 
  } = useInternshipPeriodsQuery(periodsPage, periodsDebouncedSearch, !authLoading);

  // 3. Query All Years (Untuk dropdown dan perhitungan status aktif instan)
  const { data: allYears = [] } = useAllAcademicYearsQuery(!authLoading);

  // 4. Query All Periods (Untuk perhitungan status aktif instan)
  const { data: allPeriods = [] } = useAllInternshipPeriodsQuery(!authLoading);

  // ==========================================
  //  YEAR FORM SUBMISSIONS (MODAL ACTION)
  // ==========================================
  const handleOpenYearCreate = () => {
    setEditingYearId(null);
    setYearName("");
    setYearIsActive(false);
    setIsYearModalOpen(true);
  };

  const handleOpenYearEdit = (year: any) => {
    setEditingYearId(year.id);
    setYearName(year.name);
    setYearIsActive(!!year.is_active);
    setIsYearModalOpen(true);
  };

  const handleSubmitYearForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!yearName.trim()) {
      showToast("Nama Wajib Diisi", "Silakan masukkan nama tahun ajaran.", "error");
      return;
    }

    setIsYearsSaving(true);
    try {
      if (editingYearId) {
        await api.put(`/v1/school/academic-years/${editingYearId}`, {
          name: yearName.trim(),
          is_active: yearIsActive
        });
        showToast("Tahun Ajaran Diperbarui", `Tahun ajaran '${yearName}' berhasil disimpan.`, "success");
      } else {
        await api.post("/v1/school/academic-years", {
          name: yearName.trim(),
          is_active: yearIsActive
        });
        showToast("Tahun Ajaran Dibuat", `Tahun ajaran baru '${yearName}' berhasil dibuat.`, "success");
      }
      
      setIsYearModalOpen(false);
      setYearName("");
      setYearIsActive(false);
      setEditingYearId(null);

      // Invalidate queries untuk auto-refetch data instan di background
      queryClient.invalidateQueries({ queryKey: ["academicYears"] });
      queryClient.invalidateQueries({ queryKey: ["allAcademicYears"] });
    } catch (err: any) {
      console.error("Gagal menyimpan tahun ajaran:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");
    } finally {
      setIsYearsSaving(false);
    }
  };

  const handleDeleteYearClick = (year: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Tahun Ajaran",
      message: `Apakah Anda yakin ingin menghapus tahun ajaran '${year.name}'? Menghapus periode ini dapat memengaruhi data penempatan, bimbingan, dan laporan jurnal PKL siswa yang terkait.`,
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/v1/school/academic-years/${year.id}`);
          showToast("Tahun Ajaran Hapus", `Tahun ajaran '${year.name}' berhasil dihapus.`, "success");
          queryClient.invalidateQueries({ queryKey: ["academicYears"] });
          queryClient.invalidateQueries({ queryKey: ["allAcademicYears"] });
        } catch (err: any) {
          console.error("Gagal menghapus tahun ajaran:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
          closeAlert();
        }
      }
    });
  };

  const handleDeletePeriodClick = (period: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Periode PKL",
      message: `Apakah Anda yakin ingin menghapus periode PKL '${period.name}'? Menghapus periode ini dapat memengaruhi penempatan dan laporan bimbingan PKL siswa yang aktif pada periode ini.`,
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/v1/school/internship-periods/${period.id}`);
          showToast("Periode PKL Dihapus", `Periode PKL '${period.name}' berhasil dihapus.`, "success");
          queryClient.invalidateQueries({ queryKey: ["internshipPeriods"] });
          queryClient.invalidateQueries({ queryKey: ["allInternshipPeriods"] });
        } catch (err: any) {
          console.error("Gagal menghapus periode PKL:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
          closeAlert();
        }
      }
    });
  };

  // Helper formats
  const formatJoinedDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const hasWriteAccess = hasRole("Super Admin") || hasPermission("academic-years:create");

  // Perhitungan dinamis dari data cache utuh (allYears & allPeriods)
  const activeYearName = allYears.find((y: any) => y.is_active)?.name || "-";
  const activePeriodName = allPeriods.find((p: any) => p.is_active)?.name || "-";
  const totalYears = allYears.length;

  const academicYears = yearsResult.data;
  const yearsPagination = yearsResult.pagination;

  const internshipPeriods = periodsResult.data;
  const periodsPagination = periodsResult.pagination;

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

      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />

      {/* Title Header */}
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
          <Calendar size={22} className="text-zinc-500" />
          Setup Periode & Tahun Ajaran
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Kelola periode tahun ajaran aktif dan tahapan periode PKL untuk penempatan dan bimbingan angkatan siswa.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-500 uppercase tracking-wider block">
              Tahun Ajaran Aktif
            </span>
            <p className="text-xl md:text-2xl font-extrabold text-zinc-950 truncate">
              {activeYearName}
            </p>
            <span className="text-sm text-zinc-400 font-medium">Acuan aktif sistem</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <CalendarCheck2 size={22} />
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-500 uppercase tracking-wider block">
              Periode PKL Aktif
            </span>
            <p className="text-xl md:text-2xl font-extrabold text-zinc-950 truncate" title={activePeriodName}>
              {activePeriodName}
            </p>
            <span className="text-sm text-zinc-400 block">Tahapan bimbingan aktif</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <Clock size={22} />
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-zinc-500 uppercase tracking-wider block">
              Total Tahun Ajaran
            </span>
            <p className="text-xl md:text-2xl font-extrabold text-zinc-950">
              {totalYears} Angkatan
            </p>
            <span className="text-sm text-zinc-400 block">Jumlah angkatan terdaftar</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <Calendar size={22} />
          </div>
        </div>
      </div>

      {/* Tab Switcher (Segmented Control) */}
      <div className="bg-zinc-100 p-1 rounded-lg border border-zinc-200 flex max-w-md w-full shadow-inner gap-1">
        <button
          onClick={() => {
            setActiveTab("year");
            setErrorMsg("");
          }}
          className={`flex-1 py-2 text-sm md:text-base font-bold rounded-md transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === "year"
              ? "bg-white text-zinc-950 shadow-sm border border-zinc-200/50"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <Calendar size={16} />
          1. Tahun Ajaran
        </button>
        <button
          onClick={() => {
            setActiveTab("period");
            setErrorMsg("");
          }}
          className={`flex-1 py-2 text-sm md:text-base font-bold rounded-md transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === "period"
              ? "bg-white text-zinc-950 shadow-sm border border-zinc-200/50"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <Clock size={16} />
          2. Periode PKL
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
          <Info className="shrink-0 mt-0.5" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ========================================================
          TAB 1: TAHUN AJARAN LIST
         ======================================================== */}
      {activeTab === "year" && (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm space-y-4">
          
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
              Daftar Tahun Ajaran
            </h3>
            
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
              <div className="w-full sm:w-64">
                <SearchInput
                  placeholder="Cari tahun ajaran..."
                  value={yearsSearch}
                  onChange={setYearsSearch}
                />
              </div>

              {hasWriteAccess && (
                <Button
                  variant="solid"
                  onClick={handleOpenYearCreate}
                  className="flex items-center justify-center gap-1.5 shrink-0"
                >
                  <PlusCircle size={14} />
                  Tambah Tahun Ajaran
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white relative">
            {isYearsLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
                <RefreshCw size={24} className="text-zinc-500 animate-spin" />
              </div>
            )}

            <div className={`overflow-x-auto transition duration-250 ${isYearsLoading ? "blur-[1.5px]" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center w-12">No</TableHead>
                    <TableHead>Tahun Ajaran</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tgl Dibuat</TableHead>
                    <TableHead className="text-right w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {academicYears.length === 0 && !isYearsLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-16 text-center text-zinc-400 italic">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <Info size={28} className="text-zinc-300" />
                          <span>Belum ada data tahun ajaran.</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    academicYears.map((year: any, index: number) => {
                      const rowNumber = index + 1 + (yearsPagination.current_page - 1) * yearsPagination.per_page;
                      return (
                        <TableRow key={year.id}>
                          <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                            {rowNumber}
                          </TableCell>
                          <TableCell className="font-bold text-zinc-950">
                            {year.name}
                          </TableCell>
                          <TableCell>
                            {year.is_active ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-sm font-bold text-emerald-700 uppercase tracking-wide">
                                Aktif
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-sm font-bold text-zinc-500 uppercase tracking-wide">
                                Nonaktif
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-zinc-500">
                            {formatJoinedDate(year.created_at)}
                          </TableCell>
                          <TableCell className="text-right w-24">
                            <div className="flex justify-end items-center gap-2">
                              <button
                                onClick={() => setSelectedDetail({ type: "year", data: year })}
                                className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                                title="Detail tahun ajaran"
                              >
                                <Eye size={13} />
                              </button>
                              {hasWriteAccess && (
                                <>
                                  <button
                                    onClick={() => handleOpenYearEdit(year)}
                                    className="p-1 rounded text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
                                    title="Edit tahun ajaran"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteYearClick(year)}
                                    className="p-1 rounded hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                    title="Hapus tahun ajaran"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <TablePagination
              current_page={yearsPagination.current_page}
              last_page={yearsPagination.last_page}
              total={yearsPagination.total}
              per_page={yearsPagination.per_page}
              dataCount={academicYears.length}
              onPageChange={(page) => setYearsPage(page)}
              isLoading={isYearsLoading}
            />
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: PERIODE PKL LIST
         ======================================================== */}
      {activeTab === "period" && (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm space-y-4">
          
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
              Daftar Periode PKL
            </h3>
            
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
              <div className="w-full sm:w-64">
                <SearchInput
                  placeholder="Cari nama periode..."
                  value={periodsSearch}
                  onChange={setPeriodsSearch}
                />
              </div>

              {hasWriteAccess && (
                <Button
                  variant="solid"
                  onClick={() => router.push("/dashboard/academic-year/period/create")}
                  className="flex items-center justify-center gap-1.5 shrink-0"
                >
                  <PlusCircle size={14} />
                  Tambah Periode PKL
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white relative">
            {isPeriodsLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
                <RefreshCw size={24} className="text-zinc-500 animate-spin" />
              </div>
            )}

            <div className={`overflow-x-auto transition duration-250 ${isPeriodsLoading ? "blur-[1.5px]" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center w-12">No</TableHead>
                    <TableHead>Tahun Ajaran</TableHead>
                    <TableHead>Nama Periode</TableHead>
                    <TableHead>Mulai</TableHead>
                    <TableHead>Selesai</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {internshipPeriods.length === 0 && !isPeriodsLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-16 text-center text-zinc-400 italic">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <Info size={28} className="text-zinc-300" />
                          <span>Belum ada data periode PKL.</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    internshipPeriods.map((period: any, index: number) => {
                      const rowNumber = index + 1 + (periodsPagination.current_page - 1) * periodsPagination.per_page;
                      return (
                        <TableRow key={period.id}>
                          <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                            {rowNumber}
                          </TableCell>
                          <TableCell className="font-mono text-zinc-950 font-bold">
                            {period.academic_year?.name || "-"}
                          </TableCell>
                          <TableCell className="font-bold text-zinc-950">
                            {period.name}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-zinc-700">
                            {formatJoinedDate(period.start_date)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-zinc-700">
                            {formatJoinedDate(period.end_date)}
                          </TableCell>
                          <TableCell>
                            {period.is_active ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-sm font-bold text-emerald-700 uppercase tracking-wide">
                                Aktif
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-sm font-bold text-zinc-500 uppercase tracking-wide">
                                Nonaktif
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right w-24">
                            <div className="flex justify-end items-center gap-2">
                              <button
                                onClick={() => setSelectedDetail({ type: "period", data: period })}
                                className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                                title="Detail periode PKL"
                              >
                                <Eye size={13} />
                              </button>
                              {hasWriteAccess && (
                                <>
                                  <button
                                    onClick={() => router.push(`/dashboard/academic-year/period/${period.id}/edit`)}
                                    className="p-1 rounded text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
                                    title="Edit periode PKL"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    onClick={() => handleDeletePeriodClick(period)}
                                    className="p-1 rounded hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                    title="Hapus periode"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <TablePagination
              current_page={periodsPagination.current_page}
              last_page={periodsPagination.last_page}
              total={periodsPagination.total}
              per_page={periodsPagination.per_page}
              dataCount={internshipPeriods.length}
              onPageChange={(page) => setPeriodsPage(page)}
              isLoading={isPeriodsLoading}
            />
          </div>
        </div>
      )}

      {/* ========================================================
          TAHUN AJARAN FORM MODAL
         ======================================================== */}
      {isYearModalOpen && (
        <div 
          onClick={() => setIsYearModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
          >
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
              <h3 className="text-base md:text-lg font-bold text-zinc-950">
                {editingYearId ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}
              </h3>
              <button
                onClick={() => setIsYearModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitYearForm}>
              <div className="p-6 space-y-4">
                <Input
                  label="Nama Tahun Ajaran"
                  required
                  id="year_name_modal"
                  value={yearName}
                  onChange={(e) => setYearName(e.target.value)}
                  placeholder="Contoh: 2025/2026"
                />

                <div className="flex items-center gap-2.5 pt-2">
                  <input
                    type="checkbox"
                    id="year_is_active_modal"
                    checked={yearIsActive}
                    onChange={(e) => setYearIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-900 cursor-pointer accent-zinc-900"
                  />
                  <label htmlFor="year_is_active_modal" className="text-sm font-semibold text-zinc-700 cursor-pointer select-none">
                    Setel Sebagai Aktif
                  </label>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsYearModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={isYearsSaving}
                  isLoading={isYearsSaving}
                  className="flex items-center gap-1.5"
                >
                  <Save size={14} />
                  Simpan
                </Button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-150 bg-zinc-50">
              <h2 className="text-base font-bold text-zinc-950">
                {selectedDetail.type === "year" ? "Detail Tahun Ajaran" : "Detail Periode PKL"}
              </h2>
              <button 
                onClick={() => setSelectedDetail(null)}
                className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              {selectedDetail.type === "year" ? (
                <>
                  <div>
                    <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nama Tahun Ajaran</span>
                    <span className="text-base font-bold text-zinc-950 block mt-0.5">{selectedDetail.data.name}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Keaktifan</span>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 mt-1 text-xs font-bold border ${
                      selectedDetail.data.is_active 
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700" 
                        : "bg-zinc-100 border-zinc-200 text-zinc-500"
                    }`}>
                      {selectedDetail.data.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <div className="border-t border-zinc-100 pt-3">
                    <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Dibuat</span>
                    <span className="font-semibold text-zinc-800 font-mono mt-0.5 block">{formatJoinedDate(selectedDetail.data.created_at)}</span>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nama Periode PKL</span>
                    <span className="text-base font-bold text-zinc-950 block mt-0.5">{selectedDetail.data.name}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3">
                    <div>
                      <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tahun Ajaran</span>
                      <span className="font-semibold text-zinc-800 mt-0.5 block">{selectedDetail.data.academic_year?.name || "-"}</span>
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Keaktifan</span>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 mt-1 text-xs font-bold border ${
                        selectedDetail.data.is_active 
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700" 
                          : "bg-zinc-100 border-zinc-200 text-zinc-500"
                      }`}>
                        {selectedDetail.data.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3">
                    <div>
                      <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Mulai PKL</span>
                      <span className="font-semibold text-zinc-800 font-mono mt-0.5 block">{formatJoinedDate(selectedDetail.data.start_date)}</span>
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Selesai PKL</span>
                      <span className="font-semibold text-zinc-800 font-mono mt-0.5 block">{formatJoinedDate(selectedDetail.data.end_date)}</span>
                    </div>
                  </div>
                  <div className="border-t border-zinc-100 pt-3">
                    <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Konfigurasi</span>
                    <span className="font-semibold text-zinc-800 font-mono mt-0.5 block">{formatJoinedDate(selectedDetail.data.created_at)}</span>
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center justify-end px-5 py-4 border-t border-zinc-100 bg-zinc-50">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedDetail(null)}
                className="cursor-pointer"
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
