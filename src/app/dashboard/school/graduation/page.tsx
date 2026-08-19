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

import { GraduationTableComponent } from "./_components/GraduationTableComponent";
import { InternshipPlacement, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";
import { useGraduationPlacementsQuery } from "@/hooks/queries/useGraduationQueries";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useFinalizeGraduationMutation } from "@/hooks/mutations/useGraduationMutations";
import { useRouter } from "next/navigation";
import { academicService } from "@/services/academicService";
import AsyncSelect from "@/components/ui/AsyncSelect";

export default function KelulusanPage() {
  const { hasPermission } = useAuthStore();

  const router = useRouter();

  const canRead = hasPermission("alumni-archive:read");
  const canUpdate = hasPermission("alumni-archive:update");

  // Filters & Pagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState("Active");
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterPeriodLabel, setFilterPeriodLabel] = useState("");

  const { data: periodsData } = useInternshipPeriodsQuery();
  const activePeriod = periodsData?.data?.find((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => p.is_active && p.academic_year?.is_active);
  const effectiveFilterPeriod = filterPeriod || (activePeriod ? String(activePeriod.id) : "");
  const effectiveFilterPeriodLabel = filterPeriodLabel || (activePeriod ? activePeriod.name : "");

  const fetchPeriodOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await academicService.getInternshipPeriods({ search: query, per_page, active_academic_year: 1 });
    const list = res.data?.data || [];
    return list.map((p: { id: number; name: string; academic_year?: { name: string } }) => ({
      value: String(p.id),
      label: p.name,
    }));
  }, []);

  // Selected placement modal state
  const { selectedData: selectedPlacement, setSelectedData: setSelectedPlacement } = useModalState<InternshipPlacement>();
  const [placementToFinalize, setPlacementToFinalize] = useState<InternshipPlacement | null>(null);

  const handleSelectPlacement = useCallback((p: InternshipPlacement) => {
    router.push(`/dashboard/school/graduation/${p.id}`);
  }, [router]);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, effectiveFilterPeriod, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (statusFilter) p.status = statusFilter;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    return p;
  }, [page, perPage, statusFilter, debouncedSearch, effectiveFilterPeriod]);

  // TanStack Query & Mutation
  const { data: placementsQueryResult, isLoading: isLoadingPlacements, error } = useGraduationPlacementsQuery(queryParams);
  const finalizeGraduationMutation = useFinalizeGraduationMutation();

  const placements: InternshipPlacement[] = useMemo(() => placementsQueryResult?.data || [], [placementsQueryResult?.data]);

  useEffect(() => {
    if (placementsQueryResult?.meta) {
      setPaginationMeta(placementsQueryResult.meta);
    }
  }, [placementsQueryResult, setPaginationMeta]);

  // Metric stats
  const activeCount = useMemo(() => placements.filter((p) => p.status === "Active").length, [placements]);
  const archivedCount = useMemo(() => placements.filter((p) => p.status === "Completed" || p.status === "Finalized").length, [placements]);

  const handleFinalizeConfirm = async () => {
    if (!placementToFinalize) return;
    try {
      await finalizeGraduationMutation.mutateAsync(placementToFinalize.id);
      setSelectedPlacement(null);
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

        {/* Page Header */}
        <PageHeader
          title="Kelulusan & Pengarsipan PKL"
          subtitle="Finalisasi status kelulusan PKL siswa dan lakukan pengarsipan alumni secara permanen."
          icon={GraduationCap}
        />

        {/* StatCards Summary */}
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

        {/* Filter Bar */}
        <div className="rounded-lg border border-border bg-white p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
          <div className="w-full">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa, NIS, atau perusahaan..."
            />
          </div>

          <div className="w-full">
            <AsyncSelect
              placeholder="Semua Periode PKL"
              value={effectiveFilterPeriod}
              initialLabel={effectiveFilterPeriodLabel}
              onChange={(val, opt) => {
                setFilterPeriod(val as string);
                setFilterPeriodLabel(opt?.label || "");
              }}
              fetchOptions={fetchPeriodOptions}
            />
          </div>

          <div className="w-full">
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

        {/* Modular Table & Pagination */}
        <div className="bg-white rounded-lg border border-border overflow-hidden shadow-sm relative">
          <GraduationTableComponent
            placements={placements}
            isLoading={isLoadingPlacements}
            selectedPlacement={selectedPlacement}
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
