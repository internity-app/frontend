"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { AcademicYearFormModal } from "./_components/AcademicYearFormModal";
import { AcademicDetailModal } from "./_components/AcademicDetailModal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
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
  const [selectedYearForEdit, setSelectedYearForEdit] = useState<any>(null);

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

  const canRead = hasRole("Super Admin") || hasPermission("academic-years:read");
  const canCreate = hasRole("Super Admin") || hasPermission("academic-years:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("academic-years:update");
  const canDelete = hasRole("Super Admin") || hasPermission("academic-years:delete");

  // Cek otorisasi baca halaman
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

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
  //  MANUAL FETCHING STATE
  // ==========================================
  const [yearsResult, setYearsResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isYearsLoading, setIsYearsLoading] = useState(true);

  const [periodsResult, setPeriodsResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isPeriodsLoading, setIsPeriodsLoading] = useState(true);

  const [allYears, setAllYears] = useState<any[]>([]);
  const [allPeriods, setAllPeriods] = useState<any[]>([]);

  const fetchYearsMetadata = async () => {
    try {
      const res = await api.get("/v1/school/academic-years", { params: { per_page: 10 } });
      setAllYears(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPeriodsMetadata = async () => {
    try {
      const res = await api.get("/v1/school/internship-periods", { params: { per_page: 10 } });
      setAllPeriods(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchYears = async () => {
    if (authLoading) return;
    try {
      setIsYearsLoading(true);
      const params: Record<string, unknown> = { page: yearsPage, per_page: 10 };
      if (yearsDebouncedSearch.trim()) {
        params.search = yearsDebouncedSearch.trim();
      }
      const res = await api.get("/v1/school/academic-years", { params });
      setYearsResult({
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || 10
        }
      });
    } catch (err) {
      console.error("Gagal mengambil tahun ajaran:", err);
    } finally {
      setIsYearsLoading(false);
    }
  };

  const fetchPeriods = async () => {
    if (authLoading) return;
    try {
      setIsPeriodsLoading(true);
      const params: Record<string, unknown> = { page: periodsPage, per_page: 10 };
      if (periodsDebouncedSearch.trim()) {
        params.search = periodsDebouncedSearch.trim();
      }
      const res = await api.get("/v1/school/internship-periods", { params });
      setPeriodsResult({
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || 10
        }
      });
    } catch (err) {
      console.error("Gagal mengambil periode:", err);
    } finally {
      setIsPeriodsLoading(false);
    }
  };

  useEffect(() => {
    fetchYearsMetadata();
    fetchPeriodsMetadata();
  }, [authLoading]);

  useEffect(() => {
    fetchYears();
  }, [yearsPage, yearsDebouncedSearch, authLoading]);

  useEffect(() => {
    fetchPeriods();
  }, [periodsPage, periodsDebouncedSearch, authLoading]);

  const handleOpenYearCreate = () => {
    setSelectedYearForEdit(null);
    setIsYearModalOpen(true);
  };

  const handleOpenYearEdit = (year: any) => {
    setSelectedYearForEdit(year);
    setIsYearModalOpen(true);
  };

  const [isDeletingYear, setIsDeletingYear] = useState(false);
  const [isDeletingPeriod, setIsDeletingPeriod] = useState(false);
  const isDeletingYearRef = useRef(false);
  const isDeletingPeriodRef = useRef(false);

  const handleDeleteYearClick = (year: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Tahun Ajaran",
      message: `Apakah Anda yakin ingin menghapus tahun ajaran '${year.name}'? Menghapus periode ini dapat memengaruhi data penempatan, bimbingan, dan laporan jurnal PKL siswa yang terkait.`,
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingYearRef.current) return;
        isDeletingYearRef.current = true;
        setIsDeletingYear(true);
        try {
          await api.delete(`/v1/school/academic-years/${year.id}`);
          showToast("Tahun Ajaran Hapus", `Tahun ajaran '${year.name}' berhasil dihapus.`, "success");
          fetchYears();
          fetchYearsMetadata();
        } catch (err: any) {
          console.error("Gagal menghapus tahun ajaran:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
          isDeletingYearRef.current = false;
          setIsDeletingYear(false);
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
        if (isDeletingPeriodRef.current) return;
        isDeletingPeriodRef.current = true;
        setIsDeletingPeriod(true);
        try {
          await api.delete(`/v1/school/internship-periods/${period.id}`);
          showToast("Periode PKL Dihapus", `Periode PKL '${period.name}' berhasil dihapus.`, "success");
          fetchPeriods();
          fetchPeriodsMetadata();
        } catch (err: any) {
          console.error("Gagal menghapus periode PKL:", err);
          showToast("Gagal Menghapus", err.response?.data?.message || "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
          isDeletingPeriodRef.current = false;
          setIsDeletingPeriod(false);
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
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Calendar size={24} className="text-zinc-500 shrink-0" />
            Setup Periode & Tahun Ajaran
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola periode tahun ajaran aktif dan tahapan periode PKL untuk penempatan dan bimbingan angkatan siswa.
          </p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Tahun Ajaran Aktif"
          value={activeYearName}
          icon={CalendarCheck2}
        />
        <StatCard
          title="Periode PKL Aktif"
          value={activePeriodName}
          icon={Clock}
        />
        <StatCard
          title="Total Tahun Ajaran"
          value={`${totalYears} Angkatan`}
          icon={Calendar}
        />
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
        <>
          
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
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

              {(hasRole("Super Admin") || hasPermission("academic-years:create")) && (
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

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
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
                              {(hasRole("Super Admin") || hasPermission("academic-years:update")) && (
                                <button
                                  onClick={() => handleOpenYearEdit(year)}
                                  className="p-1 rounded text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
                                  title="Edit tahun ajaran"
                                >
                                  <Edit2 size={13} />
                                </button>
                              )}
                              {(hasRole("Super Admin") || hasPermission("academic-years:delete")) && (
                                <button
                                  onClick={() => handleDeleteYearClick(year)}
                                  className="p-1 rounded hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                  title="Hapus tahun ajaran"
                                >
                                  <Trash2 size={13} />
                                </button>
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
        </>
      )}

      {/* ========================================================
          TAB 2: PERIODE PKL LIST
         ======================================================== */}
      {activeTab === "period" && (
        <>
          
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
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

              {(hasRole("Super Admin") || hasPermission("academic-years:create")) && (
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

          <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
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
                              {(hasRole("Super Admin") || hasPermission("academic-years:update")) && (
                                <button
                                  onClick={() => router.push(`/dashboard/academic-year/period/${period.id}/edit`)}
                                  className="p-1 rounded text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
                                  title="Edit periode PKL"
                                >
                                  <Edit2 size={13} />
                                </button>
                              )}
                              {(hasRole("Super Admin") || hasPermission("academic-years:delete")) && (
                                <button
                                  onClick={() => handleDeletePeriodClick(period)}
                                  className="p-1 rounded hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                                  title="Hapus periode PKL"
                                >
                                  <Trash2 size={13} />
                                </button>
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
        </>
      )}

      <AcademicYearFormModal
        isOpen={isYearModalOpen}
        onClose={() => setIsYearModalOpen(false)}
        initialData={selectedYearForEdit}
        onSuccess={() => {
          fetchYears();
          fetchYearsMetadata();
        }}
        showToast={showToast}
      />

      <AcademicDetailModal
        selectedDetail={selectedDetail}
        onClose={() => setSelectedDetail(null)}
      />

    </div>
  );
}
