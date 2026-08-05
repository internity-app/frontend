"use client";

import { useEffect, useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";

import { AcademicDetailModal } from "./_components/AcademicDetailModal";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import { Calendar, CalendarCheck2, Clock, PlusCircle } from "lucide-react";
import { AcademicYearTable, InternshipPeriodTable } from "./_components/AcademicYearsTables";
import { AcademicYear, InternshipPeriod } from "@/types";
import { usePagination } from "@/hooks";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useDeleteAcademicYearMutation, useDeleteInternshipPeriodMutation } from "@/hooks/mutations/useAcademicMutations";

export default function AcademicYearPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Tab State: "year" (Tahun Ajaran) atau "period" (Periode PKL)
  const [activeTab, setActiveTab] = useState<"year" | "period">("year");

  // Detail Modal State
  const [selectedDetail, setSelectedDetail] = useState<{ type: "year"; data: AcademicYear } | { type: "period"; data: InternshipPeriod } | null>(null);

  // Custom usePagination hooks
  const {
    currentPage: yearsPage,
    perPage: yearsPerPage,
    total: yearsTotal,
    lastPage: yearsLastPage,
    goToPage: setYearsPage,
    setPerPage: setYearsPerPage,
    setPaginationMeta: setYearsPaginationMeta,
  } = usePagination();

  const {
    currentPage: periodsPage,
    perPage: periodsPerPage,
    total: periodsTotal,
    lastPage: periodsLastPage,
    goToPage: setPeriodsPage,
    setPerPage: setPeriodsPerPage,
    setPaginationMeta: setPeriodsPaginationMeta,
  } = usePagination();

  const [yearsSearch, setYearsSearch] = useState("");
  const [periodsSearch, setPeriodsSearch] = useState("");

  const yearsDebouncedSearch = useDebounce(yearsSearch, 400);
  const periodsDebouncedSearch = useDebounce(periodsSearch, 400);

  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    showCancel: false,
    onConfirm: () => {},
  });

  // Reset to page 1 on search change
  useEffect(() => {
    setYearsPage(1);
  }, [yearsDebouncedSearch, setYearsPage]);

  useEffect(() => {
    setPeriodsPage(1);
  }, [periodsDebouncedSearch, setPeriodsPage]);

  const canRead = hasPermission("academic-years:read");
  const canCreate = hasPermission("academic-years:create");
  const canUpdate = hasPermission("academic-years:update");
  const canDelete = hasPermission("academic-years:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Master Periode & Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // Query Params
  const yearsQueryParams = useMemo(() => {
    const p: Record<string, unknown> = { page: yearsPage, per_page: yearsPerPage };
    if (yearsDebouncedSearch.trim()) p.search = yearsDebouncedSearch.trim();
    return p;
  }, [yearsPage, yearsPerPage, yearsDebouncedSearch]);

  const periodsQueryParams = useMemo(() => {
    const p: Record<string, unknown> = { page: periodsPage, per_page: periodsPerPage };
    if (periodsDebouncedSearch.trim()) p.search = periodsDebouncedSearch.trim();
    return p;
  }, [periodsPage, periodsPerPage, periodsDebouncedSearch]);

  // TanStack Queries & Mutations
  const { data: yearsQueryResult, isLoading: isYearsLoading } = useAcademicYearsQuery(yearsQueryParams);
  const { data: periodsQueryResult, isLoading: isPeriodsLoading } = useInternshipPeriodsQuery(periodsQueryParams);

  const deleteAcademicYearMutation = useDeleteAcademicYearMutation();
  const deleteInternshipPeriodMutation = useDeleteInternshipPeriodMutation();

  const academicYears = yearsQueryResult?.data || [];
  const internshipPeriods = periodsQueryResult?.data || [];

  useEffect(() => {
    if (yearsQueryResult?.meta) {
      setYearsPaginationMeta(yearsQueryResult.meta);
    }
  }, [yearsQueryResult, setYearsPaginationMeta]);

  useEffect(() => {
    if (periodsQueryResult?.meta) {
      setPeriodsPaginationMeta(periodsQueryResult.meta);
    }
  }, [periodsQueryResult, setPeriodsPaginationMeta]);

  const handleOpenYearCreate = () => {
    router.push("/dashboard/academic-years/create");
  };

  const handleOpenYearEdit = (year: AcademicYear) => {
    router.push(`/dashboard/academic-years/${year.id}/edit`);
  };

  const handleDeleteYearClick = (year: AcademicYear) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Tahun Ajaran",
      message: `Apakah Anda yakin ingin menghapus tahun ajaran '${year.name}'? Menghapus periode ini dapat memengaruhi data penempatan, bimbingan, dan laporan jurnal PKL siswa yang terkait.`,
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteAcademicYearMutation.mutateAsync(year.id);
        } catch (err: unknown) {
          console.error("Gagal menghapus tahun ajaran:", err);
        } finally {
          closeAlert();
        }
      },
    });
  };

  const handleDeletePeriodClick = (period: InternshipPeriod) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Periode PKL",
      message: `Apakah Anda yakin ingin menghapus periode PKL '${period.name}'? Menghapus periode ini dapat memengaruhi penempatan dan laporan bimbingan PKL siswa yang aktif pada periode ini.`,
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteInternshipPeriodMutation.mutateAsync(period.id);
        } catch (err: unknown) {
          console.error("Gagal menghapus periode PKL:", err);
        } finally {
          closeAlert();
        }
      },
    });
  };

  const activeYearName = academicYears.find((y: AcademicYear) => y.is_active)?.name || "-";
  const activePeriodName = internshipPeriods.find((p: InternshipPeriod) => p.is_active)?.name || "-";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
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
          <StatCard title="Tahun Ajaran Aktif" value={activeYearName} icon={CalendarCheck2} />
          <StatCard title="Periode PKL Aktif" value={activePeriodName} icon={Clock} />
          <StatCard title="Total Tahun Ajaran" value={`${yearsTotal} Angkatan`} icon={Calendar} />
        </div>

        {/* Tab Switcher */}
        <div className="bg-zinc-100 p-1 rounded-lg border border-zinc-200 flex max-w-md w-full shadow-inner gap-1">
          <Button
            variant={activeTab === "year" ? "solid" : "ghost"}
            className="flex-1 py-2 text-sm md:text-base font-bold rounded-md flex items-center justify-center gap-2"
            onClick={() => setActiveTab("year")}
          >
            <Calendar size={16} />
            1. Tahun Ajaran
          </Button>
          <Button
            variant={activeTab === "period" ? "solid" : "ghost"}
            className="flex-1 py-2 text-sm md:text-base font-bold rounded-md flex items-center justify-center gap-2"
            onClick={() => setActiveTab("period")}
          >
            <Clock size={16} />
            2. Periode PKL
          </Button>
        </div>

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

                <PermissionGate canAccess={canCreate}>
                  <Button
                    variant="solid"
                    onClick={handleOpenYearCreate}
                    className="flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <PlusCircle size={14} />
                    Tambah Tahun Ajaran
                  </Button>
                </PermissionGate>
              </div>
            </div>

            <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
              <AcademicYearTable
                years={academicYears}
                isLoading={isYearsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={handleOpenYearEdit}
                onDelete={(year) => handleDeleteYearClick(year)}
                onDetail={(year) => setSelectedDetail({ type: "year", data: year })}
              />

              <TablePagination
                current_page={yearsPage}
                last_page={yearsLastPage}
                total={yearsTotal}
                per_page={yearsPerPage}
                dataCount={academicYears.length}
                onPageChange={(page) => setYearsPage(page)}
                onPerPageChange={setYearsPerPage}
                isLoading={isYearsLoading}
              />
            </div>
          </>
        )}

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

                <PermissionGate canAccess={canCreate}>
                  <Button
                    variant="solid"
                    onClick={() => router.push("/dashboard/academic-years/period/create")}
                    className="flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <PlusCircle size={14} />
                    Tambah Periode PKL
                  </Button>
                </PermissionGate>
              </div>
            </div>

            <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
              <InternshipPeriodTable
                periods={internshipPeriods}
                isLoading={isPeriodsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={(period) => router.push(`/dashboard/academic-years/period/${period.id}/edit`)}
                onDelete={(period) => handleDeletePeriodClick(period)}
              />

              <TablePagination
                current_page={periodsPage}
                last_page={periodsLastPage}
                total={periodsTotal}
                per_page={periodsPerPage}
                dataCount={internshipPeriods.length}
                onPageChange={(page) => setPeriodsPage(page)}
                onPerPageChange={setPeriodsPerPage}
                isLoading={isPeriodsLoading}
              />
            </div>
          </>
        )}

        <AcademicDetailModal
          selectedDetail={selectedDetail}
          onClose={() => setSelectedDetail(null)}
        />
      </div>
    </PermissionGate>
  );
}
