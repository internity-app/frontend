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
import { usePagination, useAlertModal, useModalState } from "@/hooks";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useDeleteAcademicYearMutation, useDeleteInternshipPeriodMutation } from "@/hooks/mutations/useAcademicMutations";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export default function AcademicYearPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Tab State: "year" (Tahun Ajaran) atau "period" (Periode PKL)
  const [activeTab, setActiveTab] = useState<"year" | "period">("year");

  // Detail Modal State using useModalState hook
  const detailModal = useModalState<{ type: "year"; data: AcademicYear } | { type: "period"; data: InternshipPeriod }>();

  // Custom usePagination hooks
  const yearsPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const periodsPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [yearsSearch, setYearsSearch] = useState("");
  const [periodsSearch, setPeriodsSearch] = useState("");

  const yearsDebouncedSearch = useDebounce(yearsSearch, 400);
  const periodsDebouncedSearch = useDebounce(periodsSearch, 400);

  // Alert Modal Hook
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  // Reset to page 1 on search change
  useEffect(() => {
    yearsPagination.goToPage(1);
  }, [yearsDebouncedSearch, yearsPagination.goToPage]);

  useEffect(() => {
    periodsPagination.goToPage(1);
  }, [periodsDebouncedSearch, periodsPagination.goToPage]);

  const canRead = hasPermission("academic-years:read");
  const canCreate = hasPermission("academic-years:create");
  const canUpdate = hasPermission("academic-years:update");
  const canDelete = hasPermission("academic-years:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Master Periode & Tahun Ajaran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Query Params
  const yearsQueryParams = useMemo(() => {
    const p: Record<string, unknown> = { page: yearsPagination.currentPage, per_page: yearsPagination.perPage };
    if (yearsDebouncedSearch.trim()) p.search = yearsDebouncedSearch.trim();
    return p;
  }, [yearsPagination.currentPage, yearsPagination.perPage, yearsDebouncedSearch]);

  const periodsQueryParams = useMemo(() => {
    const p: Record<string, unknown> = { page: periodsPagination.currentPage, per_page: periodsPagination.perPage };
    if (periodsDebouncedSearch.trim()) p.search = periodsDebouncedSearch.trim();
    return p;
  }, [periodsPagination.currentPage, periodsPagination.perPage, periodsDebouncedSearch]);

  // TanStack Queries & Mutations
  const { data: yearsQueryResult, isLoading: isYearsLoading } = useAcademicYearsQuery(yearsQueryParams);
  const { data: periodsQueryResult, isLoading: isPeriodsLoading } = useInternshipPeriodsQuery(periodsQueryParams);

  const deleteAcademicYearMutation = useDeleteAcademicYearMutation();
  const deleteInternshipPeriodMutation = useDeleteInternshipPeriodMutation();

  const academicYears = yearsQueryResult?.data || [];
  const internshipPeriods = periodsQueryResult?.data || [];

  useEffect(() => {
    if (yearsQueryResult?.meta) {
      yearsPagination.setPaginationMeta(yearsQueryResult.meta);
    }
  }, [yearsQueryResult, yearsPagination.setPaginationMeta]);

  useEffect(() => {
    if (periodsQueryResult?.meta) {
      periodsPagination.setPaginationMeta(periodsQueryResult.meta);
    }
  }, [periodsQueryResult, periodsPagination.setPaginationMeta]);

  const handleOpenYearCreate = () => {
    router.push("/dashboard/academic-years/create");
  };

  const handleOpenYearEdit = (year: AcademicYear) => {
    router.push(`/dashboard/academic-years/${year.id}/edit`);
  };

  const handleDeleteYearClick = (year: AcademicYear) => {
    showAlert({
      title: "Konfirmasi Hapus Tahun Ajaran",
      message: `Apakah Anda yakin ingin menghapus tahun ajaran '${year.name}'? Menghapus periode ini dapat memengaruhi data penempatan dan laporan jurnal PKL siswa.`,
      variant: "danger",
      confirmText: "Hapus Tahun Ajaran",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteAcademicYearMutation.mutateAsync(year.id);
        } catch {
          // Handled by TanStack Query & Axios Interceptor
        } finally {
          closeAlert();
        }
      },
    });
  };

  const handleDeletePeriodClick = (period: InternshipPeriod) => {
    showAlert({
      title: "Konfirmasi Hapus Periode PKL",
      message: `Apakah Anda yakin ingin menghapus periode PKL '${period.name}'? Menghapus periode ini dapat memengaruhi penempatan dan laporan bimbingan PKL siswa.`,
      variant: "danger",
      confirmText: "Hapus Periode",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteInternshipPeriodMutation.mutateAsync(period.id);
        } catch {
          // Handled by TanStack Query & Axios Interceptor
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
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteAcademicYearMutation.isPending || deleteInternshipPeriodMutation.isPending}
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
          <StatCard title="Total Tahun Ajaran" value={`${yearsPagination.total} Angkatan`} icon={Calendar} />
        </div>

        {/* Tab Switcher */}
        <div className="bg-white p-1 rounded-lg border border-border flex max-w-md w-full shadow-2xs gap-1">
          <Button
            variant={activeTab === "year" ? "solid" : "ghost"}
            className="flex-1 py-2 text-xs md:text-sm font-bold rounded-md flex items-center justify-center gap-2 cursor-pointer"
            onClick={() => setActiveTab("year")}
          >
            <Calendar size={16} />
            1. Tahun Ajaran
          </Button>
          <Button
            variant={activeTab === "period" ? "solid" : "ghost"}
            className="flex-1 py-2 text-xs md:text-sm font-bold rounded-md flex items-center justify-center gap-2 cursor-pointer"
            onClick={() => setActiveTab("period")}
          >
            <Clock size={16} />
            2. Periode PKL
          </Button>
        </div>

        {activeTab === "year" && (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-border p-4 rounded-lg shadow-2xs">
              <h3 className="text-xs font-bold text-navy uppercase tracking-wider">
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
                    className="flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PlusCircle size={16} />
                    Tambah Tahun Ajaran
                  </Button>
                </PermissionGate>
              </div>
            </div>

            <div className="overflow-hidden border border-border rounded-lg bg-white shadow-2xs relative">
              <AcademicYearTable
                years={academicYears}
                isLoading={isYearsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={handleOpenYearEdit}
                onDelete={(year) => handleDeleteYearClick(year)}
                onDetail={(year) => detailModal.openView({ type: "year", data: year })}
              />

              <TablePagination
                current_page={yearsPagination.currentPage}
                last_page={yearsPagination.lastPage}
                total={yearsPagination.total}
                per_page={yearsPagination.perPage}
                dataCount={academicYears.length}
                onPageChange={yearsPagination.goToPage}
                onPerPageChange={yearsPagination.setPerPage}
                isLoading={isYearsLoading}
              />
            </div>
          </>
        )}

        {activeTab === "period" && (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-border p-4 rounded-lg shadow-2xs">
              <h3 className="text-xs font-bold text-navy uppercase tracking-wider">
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
                    className="flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PlusCircle size={16} />
                    Tambah Periode PKL
                  </Button>
                </PermissionGate>
              </div>
            </div>

            <div className="overflow-hidden border border-border rounded-lg bg-white shadow-2xs relative">
              <InternshipPeriodTable
                periods={internshipPeriods}
                isLoading={isPeriodsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={(period) => router.push(`/dashboard/academic-years/period/${period.id}/edit`)}
                onDelete={(period) => handleDeletePeriodClick(period)}
                onDetail={(period) => detailModal.openView({ type: "period", data: period })}
              />

              <TablePagination
                current_page={periodsPagination.currentPage}
                last_page={periodsPagination.lastPage}
                total={periodsPagination.total}
                per_page={periodsPagination.perPage}
                dataCount={internshipPeriods.length}
                onPageChange={periodsPagination.goToPage}
                onPerPageChange={periodsPagination.setPerPage}
                isLoading={isPeriodsLoading}
              />
            </div>
          </>
        )}

        <AcademicDetailModal
          selectedDetail={detailModal.selectedData}
          onClose={detailModal.closeModal}
        />
      </div>
    </PermissionGate>
  );
}
