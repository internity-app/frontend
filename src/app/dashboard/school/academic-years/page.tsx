"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";

const AcademicDetailModal = dynamic(() => import("./_components/AcademicDetailModal").then(mod => mod.AcademicDetailModal), { ssr: false });
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import { Calendar, CalendarCheck2, Clock,  Save } from "lucide-react";
import { AcademicYearTable, InternshipPeriodTable } from "./_components/AcademicYearsTables";
import { AcademicYear, InternshipPeriod, QueryParams } from "@/types";
import { usePagination, useAlertModal, useModalState } from "@/hooks";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useDeleteAcademicYearMutation } from '@/hooks/mutations/school/academicYearsMutations';
import { useDeleteInternshipPeriodMutation } from '@/hooks/mutations/school/internshipPeriodsMutations';
import { DEFAULT_PAGE_SIZE } from "@/constants";

export default function AcademicYearPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"year" | "period">("year");

  const detailModal = useModalState<{ type: "year" | "period"; id: number }>();

  const yearsPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const periodsPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [yearsSearch, setYearsSearch] = useState("");
  const [periodsSearch, setPeriodsSearch] = useState("");

  const yearsDebouncedSearch = useDebounce(yearsSearch, 400);
  const periodsDebouncedSearch = useDebounce(periodsSearch, 400);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    yearsPagination.goToPage(1);
  }, [yearsDebouncedSearch, yearsPagination]);

  useEffect(() => {
    periodsPagination.goToPage(1);
  }, [periodsDebouncedSearch, periodsPagination]);
  const canAccessPage = hasPermission("academic-years:create");
  const canCreate = hasPermission("academic-years:create");
  const canUpdate = hasPermission("academic-years:update");
  const canDelete = hasPermission("academic-years:delete");

  const yearsQueryParams = useMemo(() => {
    const p: QueryParams = { page: yearsPagination.currentPage, per_page: yearsPagination.perPage };
    if (yearsDebouncedSearch.trim()) p.search = yearsDebouncedSearch.trim();
    return p;
  }, [yearsPagination.currentPage, yearsPagination.perPage, yearsDebouncedSearch]);

  const periodsQueryParams = useMemo(() => {
    const p: QueryParams = { page: periodsPagination.currentPage, per_page: periodsPagination.perPage };
    if (periodsDebouncedSearch.trim()) p.search = periodsDebouncedSearch.trim();
    return p;
  }, [periodsPagination.currentPage, periodsPagination.perPage, periodsDebouncedSearch]);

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
  }, [yearsQueryResult, yearsPagination]);

  useEffect(() => {
    if (periodsQueryResult?.meta) {
      periodsPagination.setPaginationMeta(periodsQueryResult.meta);
    }
  }, [periodsQueryResult, periodsPagination]);

  const handleOpenYearCreate = () => {
    router.push("/dashboard/school/academic-years/create");
  };

  const handleOpenYearEdit = (year: AcademicYear) => {
    router.push(`/dashboard/school/academic-years/${year.id}/edit`);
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
        } finally {
          closeAlert();
        }
      },
    });
  };

  const activeYearName = academicYears.find((y: AcademicYear) => y.is_active)?.name || "-";
  const activePeriodName = internshipPeriods.find((p: InternshipPeriod) => p.is_active)?.name || "-";

  return (
    <PermissionGate canAccess={canAccessPage} redirectTo="/dashboard">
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
          subtitle="Kelola periode tahun ajaran aktif dan periode PKL."
          icon={Calendar}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Tahun Ajaran Aktif" value={activeYearName} icon={CalendarCheck2} />
          <StatCard title="Periode PKL Aktif" value={activePeriodName} icon={Clock} />
          <StatCard title="Total Tahun Ajaran" value={`${yearsPagination.total} Angkatan`} icon={Calendar} />
        </div>

        <div className="bg-white p-1 rounded-lg border border-slate-200 flex w-full shadow-sm gap-1">
          <Button
            variant={activeTab === "year" ? "gradient" : "ghost"}
            className="flex items-center justify-center gap-2 cursor-pointer"
            onClick={() => setActiveTab("year")}
            size="lg"
          >
            <Calendar size={16} />
            1. Tahun Ajaran
          </Button>
          <Button
            variant={activeTab === "period" ? "gradient" : "ghost"}
            className="flex items-center justify-center gap-2 cursor-pointer"
            onClick={() => setActiveTab("period")}
            size="lg"
          >
            <Clock size={16} />
            2. Periode PKL
          </Button>
        </div>

        {activeTab === "year" && (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-slate-200 p-4 rounded-lg shadow-sm">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider">
                Daftar Tahun Ajaran
              </h3>

              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
                <PermissionGate canAccess={canCreate}>
                  <Button
                    variant="teal-internity"
                    onClick={handleOpenYearCreate}
                    className="flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Save size={14} />
                    Tambah Tahun Ajaran
                  </Button>
                </PermissionGate>
              </div>
            </div>

            <FilterContainer
              hasActiveFilters={yearsSearch.length > 0}
              onReset={() => setYearsSearch("")}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div className="sm:col-span-2">
                  <SearchInput
                    placeholder="Cari tahun ajaran..."
                    value={yearsSearch}
                    onChange={setYearsSearch}
                  />
                </div>
              </div>
            </FilterContainer>

            <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
              <AcademicYearTable
                years={academicYears}
                isLoading={isYearsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={handleOpenYearEdit}
                onDelete={(year) => handleDeleteYearClick(year)}
                onDetail={(year) => detailModal.openView({ type: "year", id: year.id })}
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
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-slate-200 p-4 rounded-lg shadow-sm">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider">
                Daftar Periode PKL
              </h3>

              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
                <PermissionGate canAccess={canCreate}>
                  <Button
                    variant="teal-internity"
                    onClick={() => router.push("/dashboard/school/academic-years/period/create")}
                    className="flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Save size={14} />
                    Tambah Periode PKL
                  </Button>
                </PermissionGate>
              </div>
            </div>

            <FilterContainer
              hasActiveFilters={periodsSearch.length > 0}
              onReset={() => setPeriodsSearch("")}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div className="sm:col-span-2">
                  <SearchInput
                    placeholder="Cari nama periode..."
                    value={periodsSearch}
                    onChange={setPeriodsSearch}
                  />
                </div>
              </div>
            </FilterContainer>

            <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
              <InternshipPeriodTable
                periods={internshipPeriods}
                isLoading={isPeriodsLoading}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={(period) => router.push(`/dashboard/school/academic-years/period/${period.id}/edit`)}
                onDelete={(period) => handleDeletePeriodClick(period)}
                onDetail={(period) => detailModal.openView({ type: "period", id: period.id })}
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

