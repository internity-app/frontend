"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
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
import { certificateService } from "@/services";
import { InternshipPlacement, Certificate } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";
import { useGraduationPlacementsQuery } from "@/hooks/queries/useGraduationQueries";
import { useFinalizeGraduationMutation } from "@/hooks/mutations/useGraduationMutations";
import { useRouter } from "next/navigation";

export default function KelulusanPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  useEffect(() => {
    setHeaderTitle("Kelulusan & Pengarsipan PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("alumni-archive:read");
  const canUpdate = hasPermission("alumni-archive:update");

  // Filters & Pagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState("Active");

  // Selected placement modal state
  const { selectedData: selectedPlacement, setSelectedData: setSelectedPlacement } = useModalState<InternshipPlacement>();
  const [placementToFinalize, setPlacementToFinalize] = useState<InternshipPlacement | null>(null);

  const handleSelectPlacement = useCallback((p: InternshipPlacement) => {
    router.push(`/dashboard/grade-summary/${p.id}`);
  }, [router]);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, setPage]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (statusFilter) p.status = statusFilter;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, statusFilter, debouncedSearch]);

  // TanStack Query & Mutation
  const { data: placementsQueryResult, isLoading: isLoadingPlacements } = useGraduationPlacementsQuery(queryParams);
  const finalizeGraduationMutation = useFinalizeGraduationMutation();

  const placements: InternshipPlacement[] = placementsQueryResult?.data || [];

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
        <div className="rounded-lg border border-border bg-white p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="w-full md:w-80">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa, NIS, atau perusahaan..."
            />
          </div>

          <div className="w-full md:w-56">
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
