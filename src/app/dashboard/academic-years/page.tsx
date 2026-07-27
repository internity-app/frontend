"use client";

import React, { useEffect, useState, useRef } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { AcademicYearCreateModal } from "./_components/AcademicYearCreateModal";
import { AcademicYearEditModal } from "./_components/AcademicYearEditModal";
import { AcademicDetailModal } from "./_components/AcademicDetailModal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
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
import { AcademicYearTable, InternshipPeriodTable } from "./_components/AcademicYearsTables";
import { AcademicYear, InternshipPeriod, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function AcademicYearPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Tab State: "year" (Tahun Ajaran) atau "period" (Periode PKL)
  const [activeTab, setActiveTab] = useState<"year" | "period">("year");

  // Detail Modal State
  const [selectedDetail, setSelectedDetail] = useState<{ type: "year"; data: AcademicYear } | { type: "period"; data: InternshipPeriod } | null>(null);

  // State using custom usePagination hook
  const { currentPage: yearsPage, perPage: yearsPerPage, setPerPage: setYearsPerPage, goToPage: setYearsPage, setPaginationMeta: setYearsPaginationMeta } = usePagination();
  const { currentPage: periodsPage, perPage: periodsPerPage, setPerPage: setPeriodsPerPage, goToPage: setPeriodsPage, setPaginationMeta: setPeriodsPaginationMeta } = usePagination();
  const [yearsSearch, setYearsSearch] = useState("");
  const [periodsSearch, setPeriodsSearch] = useState("");
  const [periodStatusFilter, setPeriodStatusFilter] = useState("");

  const yearsDebouncedSearch = useDebounce(yearsSearch, 400);
  const periodsDebouncedSearch = useDebounce(periodsSearch, 400);

  const [isYearModalOpen, setIsYearModalOpen] = useState(false);
  const [selectedYearForEdit, setSelectedYearForEdit] = useState<AcademicYear | null>(null);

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

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Master Periode & Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg, "Berhasil");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [yearsResult, setYearsResult] = useState<{ data: AcademicYear[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isYearsLoading, setIsYearsLoading] = useState(true);

  const [periodsResult, setPeriodsResult] = useState<{ data: InternshipPeriod[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isPeriodsLoading, setIsPeriodsLoading] = useState(true);

  const [allYears, setAllYears] = useState<AcademicYear[]>([]);
  const [allPeriods, setAllPeriods] = useState<InternshipPeriod[]>([]);

  const fetchYearsMetadata = async () => {
    try {
      const res = await academicService.getAcademicYears({ per_page: DEFAULT_PAGE_SIZE });
      setAllYears(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPeriodsMetadata = async () => {
    try {
      const res = await academicService.getInternshipPeriods({ per_page: DEFAULT_PAGE_SIZE });
      setAllPeriods(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchYears = async () => {
    if (authLoading) return;
    try {
      setIsYearsLoading(true);
      const params: Record<string, unknown> = { page: yearsPage, per_page: yearsPerPage };
      if (yearsDebouncedSearch.trim()) {
        params.search = yearsDebouncedSearch.trim();
      }
      const res = await academicService.getAcademicYears(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: yearsPage, last_page: 1, total: fetchedData.length, per_page: yearsPerPage, from: 1, to: fetchedData.length };
      setYearsResult({ data: fetchedData, pagination: meta });
      setYearsPaginationMeta(meta);
    } catch (err: unknown) {
      console.error("Gagal mengambil tahun ajaran:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsYearsLoading(false);
    }
  };

  const fetchPeriods = async () => {
    if (authLoading) return;
    try {
      setIsPeriodsLoading(true);
      const params: Record<string, unknown> = { page: periodsPage, per_page: periodsPerPage };
      if (periodsDebouncedSearch.trim()) {
        params.search = periodsDebouncedSearch.trim();
      }
      if (periodStatusFilter) {
        params.status = periodStatusFilter;
      }
      const res = await academicService.getInternshipPeriods(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: periodsPage, last_page: 1, total: fetchedData.length, per_page: periodsPerPage, from: 1, to: fetchedData.length };
      setPeriodsResult({ data: fetchedData, pagination: meta });
      setPeriodsPaginationMeta(meta);
    } catch (err: unknown) {
      console.error("Gagal mengambil periode:", err);
      toast.error(getErrorMessage(err));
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
  }, [yearsPage, yearsPerPage, yearsDebouncedSearch, authLoading]);

  useEffect(() => {
    fetchPeriods();
  }, [periodsPage, periodsPerPage, periodsDebouncedSearch, authLoading]);

  const handleOpenYearCreate = () => {
    setSelectedYearForEdit(null);
    setIsYearModalOpen(true);
  };

  const handleOpenYearEdit = (year: AcademicYear) => {
    setSelectedYearForEdit(year);
    setIsYearModalOpen(true);
  };

  const [isDeletingYear, setIsDeletingYear] = useState(false);
  const [isDeletingPeriod, setIsDeletingPeriod] = useState(false);
  const isDeletingYearRef = useRef(false);
  const isDeletingPeriodRef = useRef(false);

  const handleDeleteYearClick = (year: AcademicYear) => {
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
          await academicService.deleteAcademicYear(year.id);
          toast.success(`Tahun ajaran '${year.name}' berhasil dihapus.`, "Tahun Ajaran Dihapus");
          fetchYears();
          fetchYearsMetadata();
        } catch (err: unknown) {
          console.error("Gagal menghapus tahun ajaran:", err);
          toast.error(getErrorMessage(err), "Gagal Menghapus");
        } finally {
          isDeletingYearRef.current = false;
          setIsDeletingYear(false);
          closeAlert();
        }
      }
    });
  };

  const handleDeletePeriodClick = (period: InternshipPeriod) => {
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
          await academicService.deleteInternshipPeriod(period.id);
          toast.success(`Periode PKL '${period.name}' berhasil dihapus.`, "Periode PKL Dihapus");
          fetchPeriods();
          fetchPeriodsMetadata();
        } catch (err: unknown) {
          console.error("Gagal menghapus periode PKL:", err);
          toast.error(getErrorMessage(err), "Gagal Menghapus");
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
  const activeYearName = allYears.find((y: AcademicYear) => y.is_active)?.name || "-";
  const activePeriodName = allPeriods.find((p: InternshipPeriod) => p.is_active)?.name || "-";
  const totalYears = allYears.length;

  const academicYears = yearsResult.data;
  const yearsPagination = yearsResult.pagination;

  const internshipPeriods = periodsResult.data;
  const periodsPagination = periodsResult.pagination;

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type="warning"
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />
      <PageHeader
        title="Setup Periode & Tahun Ajaran"
        subtitle="Kelola periode tahun ajaran aktif dan tahapan periode PKL untuk penempatan dan bimbingan angkatan siswa."
        icon={Calendar}
      />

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
        <Button
          variant={activeTab === "year" ? "solid" : "ghost"}
          className="flex-1 py-2 text-sm md:text-base font-bold rounded-md flex items-center justify-center gap-2"
          onClick={() => {
            setActiveTab("year");
          }}
        >
          <Calendar size={16} />
          1. Tahun Ajaran
        </Button>
        <Button
          variant={activeTab === "period" ? "solid" : "ghost"}
          className="flex-1 py-2 text-sm md:text-base font-bold rounded-md flex items-center justify-center gap-2"
          onClick={() => {
            setActiveTab("period");
          }}
        >
          <Clock size={16} />
          2. Periode PKL
        </Button>
      </div>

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
                    academicYears.map((year, index: number) => {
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
                              <Badge variant="success">AKTIF</Badge>
                            ) : (
                              <Badge variant="neutral">NONAKTIF</Badge>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-zinc-500">
                            {formatJoinedDate(year.created_at)}
                          </TableCell>
                          <TableCell className="text-right w-24">
                            <div className="flex justify-end items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon-sm"
                                onClick={() => setSelectedDetail({ type: "year", data: year })}
                                title="Detail tahun ajaran"
                              >
                                <Eye size={13} />
                              </Button>
                              {(hasRole("Super Admin") || hasPermission("academic-years:update")) && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleOpenYearEdit(year)}
                                  title="Edit tahun ajaran"
                                >
                                  <Edit2 size={13} />
                                </Button>
                              )}
                              {(hasRole("Super Admin") || hasPermission("academic-years:delete")) && (
                                <Button
                                  variant="danger"
                                  size="icon-sm"
                                  onClick={() => handleDeleteYearClick(year)}
                                  title="Hapus tahun ajaran"
                                >
                                  <Trash2 size={13} />
                                </Button>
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
              onPerPageChange={setYearsPerPage}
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
                  onClick={() => router.push("/dashboard/academic-years/period/create")}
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
                    internshipPeriods.map((period, index: number) => {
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
                              <Badge variant="success">AKTIF</Badge>
                            ) : (
                              <Badge variant="neutral">NONAKTIF</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right w-24">
                            <div className="flex justify-end items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon-sm"
                                onClick={() => setSelectedDetail({ type: "period", data: period })}
                                title="Detail periode PKL"
                              >
                                <Eye size={13} />
                              </Button>
                              {(hasRole("Super Admin") || hasPermission("academic-years:update")) && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => router.push(`/dashboard/academic-years/period/${period.id}/edit`)}
                                  title="Edit periode PKL"
                                >
                                  <Edit2 size={13} />
                                </Button>
                              )}
                              {(hasRole("Super Admin") || hasPermission("academic-years:delete")) && (
                                <Button
                                  variant="danger"
                                  size="icon-sm"
                                  onClick={() => handleDeletePeriodClick(period)}
                                  title="Hapus periode PKL"
                                >
                                  <Trash2 size={13} />
                                </Button>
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
              onPerPageChange={setPeriodsPerPage}
              isLoading={isPeriodsLoading}
            />
          </div>
        </>
      )}

      <AcademicYearCreateModal
        isOpen={isYearModalOpen && !selectedYearForEdit}
        onClose={() => setIsYearModalOpen(false)}
        onSuccess={() => {
          fetchYears();
          fetchYearsMetadata();
        }}
      />

      <AcademicYearEditModal
        isOpen={isYearModalOpen && !!selectedYearForEdit}
        onClose={() => {
          setIsYearModalOpen(false);
          setSelectedYearForEdit(null);
        }}
        initialData={selectedYearForEdit}
        onSuccess={() => {
          fetchYears();
          fetchYearsMetadata();
        }}
      />

      <AcademicDetailModal
        selectedDetail={selectedDetail}
        onClose={() => setSelectedDetail(null)}
      />

    </div>
    </PermissionGate>
  );
}
