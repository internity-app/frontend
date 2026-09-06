"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";

const PlacementDetailModal = dynamic(() => import("./_components/PlacementDetailModal"), { ssr: false });
const ImportPlacementModal = dynamic(() => import("./_components/ImportPlacementModal"), { ssr: false });
import { PlacementsTableComponent } from "./_components/PlacementsTableComponent";
import { InternshipPlacement, Company, QueryParams, SchoolSupervisor, User, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE, queryKeys, ROLE_IDS } from "@/constants";
import { usePagination, useModalState, useAlertModal } from "@/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { TablePagination } from "@/components/ui/Table";
import { MapPin, PlusCircle, Download, Loader2, CheckCircle2, RefreshCw } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { useCompaniesQuery } from "@/hooks/queries/useCompanyQueries";
import { useSupervisorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useUsersQuery } from "@/hooks/queries/useUserQueries";
import { useDeletePlacementMutation, useExportPlacementsMutation } from "@/hooks/mutations/usePlacementMutations";

export default function PlacementsPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");
    
  const [filterCompany, setFilterCompany] = useState("");
  const [filterCompanyLabel, setFilterCompanyLabel] = useState("");
  const [filterSupervisor, setFilterSupervisor] = useState("");
  const [filterSupervisorLabel, setFilterSupervisorLabel] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  const { selectedData: selectedPlacementDetailId, setSelectedData: setSelectedPlacementDetailId, openView: openDetailModal } = useModalState<number>();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [placementToDelete, setPlacementToDelete] = useState<number | string | null>(null);

  const canRead = hasPermission("placements:read");
  const canCreate = hasPermission("placements:create");
  const canUpdate = hasPermission("placements:update");
  const canDelete = hasPermission("placements:delete");
  const canExport = hasPermission("placements:export");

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
  

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, effectivePeriodId, filterCompany, filterSupervisor, filterStatus, setCurrentPage]);

  const placementQueryParams = useMemo(() => {
    const p: QueryParams = { page: currentPage, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    if (filterCompany) p.company_id = filterCompany;
    if (filterSupervisor) p.school_supervisor_id = filterSupervisor;
    if (filterStatus) p.status = filterStatus;
    return p;
  }, [currentPage, perPage, debouncedSearch, effectivePeriodId, filterCompany, filterSupervisor, filterStatus]);

  const { data: placementsQueryResult, isLoading: isPlacementsLoading, error: placementsError } = usePlacementsQuery(placementQueryParams);
  const deletePlacementMutation = useDeletePlacementMutation();
  const exportPlacementsMutation = useExportPlacementsMutation();

  const { data: companiesQueryResult } = useCompaniesQuery({ per_page: 20 });
  const companiesList = useMemo(() => companiesQueryResult?.data || [], [companiesQueryResult?.data]);

  const { data: rawSupervisors = [] } = useSupervisorsQuery({ role_id: ROLE_IDS.PEMBIMBING_SEKOLAH });
  const { data: usersQueryResult } = useUsersQuery({ per_page: 20 });

  const supervisorsList = useMemo(() => {
    const usersData = (usersQueryResult?.data || []) as User[];
    return rawSupervisors.map((s: SchoolSupervisor) => {
      const u = usersData.find((user) => user.id === s.user_id);
      const fullName = u?.full_name || s.full_name || s.user?.full_name || "Guru Pembimbing";
      return {
        value: String(s.id),
        label: fullName,
        sublabel: s.employee_number ? `NIP: ${s.employee_number}` : "-",
      };
    });
  }, [rawSupervisors, usersQueryResult]);

  const hasActiveFilter = !!(searchTerm || filterCompany || filterSupervisor || filterStatus);
  const handleResetFilter = () => {
    setSearchTerm("");
    setFilterCompany("");
    setFilterCompanyLabel("");
    setFilterSupervisor("");
    setFilterSupervisorLabel("");
    setFilterStatus("");
    setCurrentPage(1);
  };
  const placementsList = placementsQueryResult?.data || [];

  useEffect(() => {
    if (placementsQueryResult?.meta) {
      setPaginationMeta(placementsQueryResult.meta);
    }
  }, [placementsQueryResult, setPaginationMeta]);

  const fetchCompanyOptions = useCallback(
    async ({ search: query }: { search: string; per_page?: number }) => {
      const q = query.toLowerCase().trim();
      const filtered = companiesList.filter((c: Company) =>
        !q || c.name.toLowerCase().includes(q)
      );
      return filtered.map((c: Company) => ({
        value: String(c.id),
        label: c.name,
      }));
    },
    [companiesList]
  );

  const fetchSupervisorOptions = useCallback(
    async ({ search: query }: { search: string; per_page?: number }) => {
      const q = query.toLowerCase().trim();
      return supervisorsList.filter(
        (s) =>
          !q ||
          s.label.toLowerCase().includes(q) ||
          s.sublabel.toLowerCase().includes(q)
      );
    },
    [supervisorsList]
  );

  const handleExport = async (format: "excel" | "pdf") => {
    try {
      const params: QueryParams = {};
      if (filterCompany) params.company_id = filterCompany;
      if (filterStatus) params.status = filterStatus;
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (effectivePeriodId) params.internship_period_id = effectivePeriodId;

      await exportPlacementsMutation.mutateAsync({ params, format });
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleDeleteRequest = (id: number | string) => {
    setPlacementToDelete(id);
    showAlert({
      title: "Hapus Penempatan Siswa",
      message: "Apakah Anda yakin ingin menghapus data penempatan siswa ini? Tindakan ini tidak dapat dibatalkan.",
      variant: "danger",
      confirmText: "Hapus Penempatan",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!placementToDelete) return;
    try {
      await deletePlacementMutation.mutateAsync(placementToDelete);
    } finally {
      closeAlert();
      setPlacementToDelete(null);
    }
  };

  const activeCount = placementsList.filter((p: InternshipPlacement) => p.status === "Active").length;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
          onClose={closeAlert}
          isLoading={deletePlacementMutation.isPending}
        />

        <PlacementDetailModal
          placementId={selectedPlacementDetailId}
          onClose={() => setSelectedPlacementDetailId(null)}
        />
        
        <ImportPlacementModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
          }}
        />

        <PageHeader
          title="Penempatan Siswa PKL"
          subtitle="Kelola penempatan magang siswa ke perusahaan mitra dan alokasi guru pembimbing sekolah."
          icon={MapPin}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <PermissionGate canAccess={canCreate}>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setIsImportModalOpen(true)}
                  className="flex items-center gap-1.5 shadow-sm text-xs border-dashed border-teal text-teal hover:bg-teal/10"
                >
                  <PlusCircle size={14} />
                  Import Massal
                </Button>
              </PermissionGate>
              <PermissionGate canAccess={canExport}>
                <Button
                  variant="solid"
                  size="md"
                  onClick={() => handleExport("excel")}
                  disabled={exportPlacementsMutation.isPending || isPlacementsLoading}
                  className="flex items-center gap-2 shadow-sm bg-success hover:bg-success/90 border-none"
                >
                  {exportPlacementsMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Ekspor Excel
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => handleExport("pdf")}
                  disabled={exportPlacementsMutation.isPending || isPlacementsLoading}
                  className="flex items-center gap-2 shadow-sm"
                >
                  {exportPlacementsMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Ekspor PDF
                </Button>
              </PermissionGate>
              <PermissionGate canAccess={canCreate}>
                <Button
                  variant="solid"
                  size="md"
                  onClick={() => router.push("/dashboard/school/placements/create")}
                  className="flex items-center gap-1.5 shadow-sm"
                >
                  <PlusCircle size={14} />
                  Plot Penempatan
                </Button>
              </PermissionGate>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            title="Total Penempatan Siswa"
            value={total}
            icon={MapPin}
          />
          <StatCard
            title="Penempatan Status Aktif"
            value={activeCount}
            icon={CheckCircle2}
          />
        </div>

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm space-y-3">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 pt-1">
            <div className="w-full">
              <Select
                value={effectiveYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                options={yearOptions}
                disabled={isLoadingYears}
              />
            </div>
            <div className="w-full">
              <Select
                value={effectivePeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                options={periodOptions}
                disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 pt-1">
            <div>
              <SearchInput
                placeholder="Cari nama siswa atau perusahaan..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>

            <div>
              <AsyncSelect
                placeholder="Semua Perusahaan Mitra"
                value={filterCompany}
                initialLabel={filterCompanyLabel}
                onChange={(val, opt) => {
                  setFilterCompany(val);
                  setFilterCompanyLabel(opt?.label || "");
                }}
                fetchOptions={fetchCompanyOptions}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 pt-1">
            <div>
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "Draft", label: "Draf" },
                  { value: "Pending", label: "Menunggu Persetujuan Perusahaan" },
                  { value: "Active", label: "Aktif PKL" },
                  { value: "Completed", label: "Selesai PKL" },
                  { value: "Cancelled", label: "Dibatalkan" },
                  { value: "Dropped", label: "Putus PKL" },
                ]}
              />
            </div>

            <div>
              <AsyncSelect
                placeholder="Semua Pembimbing Sekolah"
                value={filterSupervisor}
                initialLabel={filterSupervisorLabel}
                onChange={(val, opt) => {
                  setFilterSupervisor(val);
                  setFilterSupervisorLabel(opt?.label || "");
                }}
                fetchOptions={fetchSupervisorOptions}
              />
            </div>
            {hasActiveFilter && (
              <div className="flex justify-end pt-2">
                <Button variant="outline" size="sm" onClick={handleResetFilter}>
                  <RefreshCw size={14} className="mr-2" />
                  Reset Filter
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <PlacementsTableComponent
            placements={placementsList}
            isLoading={isPlacementsLoading}
            error={placementsError as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={currentPage}
            perPage={perPage}
            onEdit={(p) => router.push(`/dashboard/school/placements/${p.id}/edit`)}
            onDelete={(id) => handleDeleteRequest(id)}
            onDetail={(p) => openDetailModal(p.id)}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={placementsList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
            isLoading={isPlacementsLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}

