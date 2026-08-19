"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo, useCallback } from "react";
import { academicService, companyService, placementService, userService } from "@/services";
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
import { InternshipPlacement, Company, QueryParams, SchoolSupervisor, Role, User, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE, queryKeys } from "@/constants";
import { usePagination, useModalState, useAlertModal } from "@/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { handleSyncExport } from "@/lib/export";
import { TablePagination } from "@/components/ui/Table";
import { MapPin, PlusCircle, Download, Loader2, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useDeletePlacementMutation } from "@/hooks/mutations/usePlacementMutations";

export default function PlacementsPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterPeriodLabel, setFilterPeriodLabel] = useState("");

  const { data: periodsData } = useInternshipPeriodsQuery();
  const activePeriod = periodsData?.data?.find((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => p.is_active && p.academic_year?.is_active);
  const effectiveFilterPeriod = filterPeriod || (activePeriod ? String(activePeriod.id) : "");
  const effectiveFilterPeriodLabel = filterPeriodLabel || (activePeriod ? activePeriod.name : "");
  const [filterCompany, setFilterCompany] = useState("");
  const [filterCompanyLabel, setFilterCompanyLabel] = useState("");
  const [filterSupervisor, setFilterSupervisor] = useState("");
  const [filterSupervisorLabel, setFilterSupervisorLabel] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);

  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State using custom useModalState hook
  const { selectedData: selectedPlacementDetailId, setSelectedData: setSelectedPlacementDetailId, openView: openDetailModal } = useModalState<number>();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Alert Modal Hook
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [placementToDelete, setPlacementToDelete] = useState<number | string | null>(null);

  const canRead = hasPermission("placements:read");
  const canCreate = hasPermission("placements:create");
  const canUpdate = hasPermission("placements:update");
  const canDelete = hasPermission("placements:delete");
  const canExport = hasPermission("placements:export");
  

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, effectiveFilterPeriod, filterCompany, filterSupervisor, filterStatus, setCurrentPage]);

  // Query parameters for placements
  const placementQueryParams = useMemo(() => {
    const p: QueryParams = { page: currentPage, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    if (filterCompany) p.company_id = filterCompany;
    if (filterSupervisor) p.school_supervisor_id = filterSupervisor;
    if (filterStatus) p.status = filterStatus;
    return p;
  }, [currentPage, perPage, debouncedSearch, effectiveFilterPeriod, filterCompany, filterSupervisor, filterStatus]);

  const { data: placementsQueryResult, isLoading: isPlacementsLoading, error: placementsError } = usePlacementsQuery(placementQueryParams);
  const deletePlacementMutation = useDeletePlacementMutation();

  const placementsList = placementsQueryResult?.data || [];

  useEffect(() => {
    if (placementsQueryResult?.meta) {
      setPaginationMeta(placementsQueryResult.meta);
    }
  }, [placementsQueryResult, setPaginationMeta]);

  // Async option fetchers for Filter Bar
  const fetchPeriodOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await academicService.getInternshipPeriods({ search: query, per_page, active_academic_year: 1 });
    const list = res.data?.data || [];
    return list.map((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => ({
      value: String(p.id),
      label: p.name,
    }));
  }, []);

  const fetchCompanyOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await companyService.getSchoolCompanies({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name,
    }));
  }, []);

  const fetchSupervisorOptions = useCallback(
    async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
      try {
        let rList = rolesList;
        if (rList.length === 0) {
          const rRes = await userService.getRoles();
          const rObj = rRes.data as Record<string, unknown>;
          rList = (Array.isArray(rObj?.data) ? rObj.data : Array.isArray(rRes.data) ? rRes.data : []) as Role[];
          setRolesList(rList);
        }
        const targetRole = rList.find((r) => r.name === "Pembimbing Sekolah" || r.name.toLowerCase().includes("pembimbing"));
        if (!targetRole?.id) return [];

        const [usersRes, supervisorsRes] = await Promise.all([
          userService.getUsers({ role_id: targetRole.id, search: query, per_page }),
          academicService.getSupervisors({ per_page: 100 }),
        ]);

        const usersList: User[] = usersRes.data?.data || [];
        const supervisorsList: SchoolSupervisor[] = supervisorsRes.data?.data || [];

        return usersList
          .map((u: User) => {
            const s = supervisorsList.find((x) => Number(x.user_id) === u.id);
            if (!s) return null;
            return {
              value: String(s.id),
              label: u.full_name,
              sublabel: `NIP: ${s.employee_number || "-"}`,
            };
          })
          .filter(Boolean) as { value: string; label: string; sublabel: string }[];
      } catch (err) {
        console.error("Gagal memuat opsi Pembimbing Sekolah:", err);
        return [];
      }
    },
    [rolesList]
  );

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
                  onClick={async () => {
                    try {
                      setIsExporting(true);
                      const params: QueryParams = { format: "excel" };
                      if (filterCompany) params.company_id = filterCompany;
                      if (filterStatus) params.status = filterStatus;
                      if (searchTerm.trim()) params.search = searchTerm.trim();
                      if (effectiveFilterPeriod) params.internship_period_id = effectiveFilterPeriod;

                      await handleSyncExport({
                        triggerExport: () => placementService.exportPlacementsReport(params),
                        successMessage: "Data penempatan magang (Excel) berhasil diunduh.",
                      });
                    } catch (err: unknown) {
                      console.error(err);
                    } finally {
                      setIsExporting(false);
                    }
                  }}
                  disabled={isExporting || isPlacementsLoading}
                  className="flex items-center gap-2 shadow-sm bg-success hover:bg-success/90 border-none"
                >
                  {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Ekspor Excel
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={async () => {
                      try {
                        setIsExporting(true);
                        const params: QueryParams = { format: "pdf" };
                        if (filterCompany) params.company_id = filterCompany;
                        if (filterStatus) params.status = filterStatus;
                        if (searchTerm.trim()) params.search = searchTerm.trim();
                        if (effectiveFilterPeriod) params.internship_period_id = effectiveFilterPeriod;

                        await handleSyncExport({
                        triggerExport: () => placementService.exportPlacementsReport(params),
                        successMessage: "Data penempatan magang (PDF) berhasil diunduh.",
                      });
                    } catch (err: unknown) {
                      console.error(err);
                    } finally {
                      setIsExporting(false);
                    }
                  }}
                  disabled={isExporting || isPlacementsLoading}
                  className="flex items-center gap-2 shadow-sm"
                >
                  {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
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
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            <div className="sm:col-span-2">
              <SearchInput
                placeholder="Cari nama siswa atau perusahaan..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>

            <div>
              <AsyncSelect
                placeholder="Semua Periode PKL"
                value={effectiveFilterPeriod}
                initialLabel={effectiveFilterPeriodLabel}
                onChange={(val, opt) => {
                  setFilterPeriod(val);
                  setFilterPeriodLabel(opt?.label || "");
                }}
                fetchOptions={fetchPeriodOptions}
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

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
            <div>
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "Draft", label: "Draft" },
                  { value: "Pending", label: "Menunggu" },
                  { value: "Active", label: "Aktif" },
                  { value: "Completed", label: "Selesai" },
                  { value: "Cancelled", label: "Dibatalkan" },
                  { value: "Dropped", label: "Dropped" },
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
          </div>
        </div>

        {/* Tabel Data */}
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
