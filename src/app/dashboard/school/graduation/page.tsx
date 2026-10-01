"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAuthStore } from "@/stores/useAuthStore";

import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Archive, CheckCircle2, GraduationCap } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import FilterContainer from "@/components/ui/FilterContainer";

import { GraduationTableComponent } from "./_components/GraduationTableComponent";
import { InternshipPlacement, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useGraduationPlacementsQuery } from '@/hooks/queries/school/placementsQueries';
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useFinalizeGraduationMutation } from '@/hooks/mutations/school/placementsMutations';
import { useRouter } from "next/navigation";

export default function KelulusanPage() {
  const { hasPermission } = useAuthStore();

  const router = useRouter();

  const canRead = hasPermission("alumni-archive:read");
  const canUpdate = hasPermission("alumni-archive:update");

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({
    academic_year_id: effectiveYearId || undefined,
    per_page: 50,
  });

  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const handleYearChange = (newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const [placementToFinalize, setPlacementToFinalize] = useState<InternshipPlacement | null>(null);

  const handleSelectPlacement = useCallback((p: InternshipPlacement) => {
    router.push(`/dashboard/school/graduation/${p.id}`);
  }, [router]);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, effectivePeriodId, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (statusFilter) p.status = statusFilter;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, statusFilter, debouncedSearch, effectivePeriodId]);

  const { data: placementsQueryResult, isLoading: isLoadingPlacements, error } = useGraduationPlacementsQuery(queryParams);
  const finalizeGraduationMutation = useFinalizeGraduationMutation();

  const placements: InternshipPlacement[] = useMemo(() => placementsQueryResult?.data || [], [placementsQueryResult?.data]);

  useEffect(() => {
    if (placementsQueryResult?.meta) {
      setPaginationMeta(placementsQueryResult.meta);
    }
  }, [placementsQueryResult, setPaginationMeta]);

  const activeCount = useMemo(() => placements.filter((p) => p.status === "Active").length, [placements]);
  const archivedCount = useMemo(() => placements.filter((p) => p.status === "Completed" || p.status === "Finalized").length, [placements]);

  const handleFinalizeConfirm = async () => {
    if (!placementToFinalize) return;
    try {
      await finalizeGraduationMutation.mutateAsync(placementToFinalize.id);
    } catch (err: unknown) {
      console.error("Failed to finalize graduation:", err);
    } finally {
      closeAlert();
      setPlacementToFinalize(null);
    }
  };

  const handleTriggerFinalize = (placement: InternshipPlacement) => {
    setPlacementToFinalize(placement);
    const studentName = placement.student?.full_name || "Siswa";
    showAlert({
      title: "Konfirmasi Finalisasi Kelulusan PKL",
      message: `Apakah Anda yakin ingin memfinalisasi kelulusan PKL untuk ${studentName}? Data penempatan akan diarsipkan.`,
      variant: "warning",
      confirmText: "Finalisasi Kelulusan",
      showCancel: true,
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="warning"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleFinalizeConfirm}
          onClose={closeAlert}
          isLoading={finalizeGraduationMutation.isPending}
        />

        <PageHeader
          title="Kelulusan & Pengarsipan PKL"
          subtitle="Finalisasi status kelulusan PKL siswa dan lakukan pengarsipan alumni secara permanen."
          icon={GraduationCap}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Penempatan Terdaftar"
            value={total}
            icon={GraduationCap}
          />
          <StatCard
            title="PKL Aktif Berjalan"
            value={activeCount}
            icon={CheckCircle2}
          />
          <StatCard
            title="Telah Diarsipkan (Alumni)"
            value={archivedCount}
            icon={Archive}
          />
        </div>

        <FilterContainer
          hasActiveFilters={Boolean(search || statusFilter || selectedYearId || selectedPeriodId)}
          onReset={() => {
            setSearch("");
            setStatusFilter("");
            setSelectedYearId("");
            setSelectedPeriodId("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <SearchInput
                value={search}
                onChange={(val) => setSearch(val)}
                placeholder="Cari nama siswa, NIS, atau perusahaan..."
              />
            </div>
            <div>
              <Select
                value={effectiveYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                options={yearOptions}
                disabled={isLoadingYears}
              />
            </div>
            <div>
              <Select
                value={effectivePeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                options={periodOptions}
                disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
              />
            </div>
            <div>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Status Penempatan" },
                  { value: "Active", label: "Penempatan Aktif" },
                  { value: "Completed", label: "Telah Diarsipkan (Alumni)" },
                ]}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm relative">
          <GraduationTableComponent
            placements={placements}
            isLoading={isLoadingPlacements}
            onSelectPlacement={handleSelectPlacement}
            onTriggerFinalize={handleTriggerFinalize}
            canUpdate={canUpdate}
            error={error as AxiosError<ApiErrorResponse> | null}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={placements.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoadingPlacements}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
