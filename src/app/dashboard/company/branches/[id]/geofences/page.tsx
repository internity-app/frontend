"use client";

import { useEffect, useState, useMemo, use } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import { ArrowLeft, MapPin, PlusCircle } from "lucide-react";
import { GeofencesTableComponent } from "./_components/GeofencesTableComponent";
import { Geofence, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { useGeofencesQuery } from "@/hooks/queries/company/geofencesQueries";
import { useDeleteGeofenceMutation } from "@/hooks/mutations/company/geofencesMutations";
import { useCompanyBranchDetailQuery } from "@/hooks/queries/company/branchesQueries";

export default function GeofencesPage({ params }: { params: Promise<{ id: string }> }) {
  const { hasPermission, hasRoleType, isLoading: authLoading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const branchId = Number(resolvedParams.id);
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;

  // Pagination & Filter States
  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Alert Modal Hook
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [geofenceToDelete, setGeofenceToDelete] = useState<Geofence | null>(null);

  const canRead = hasPermission("company-branches:read");
  const canCreate = hasPermission("company-branches:create");
  const canUpdate = hasPermission("company-branches:update");
  const canDelete = hasPermission("company-branches:delete");

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, setCurrentPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
      company_branch_id: branchId,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [currentPage, perPage, debouncedSearch, branchId]);

  const { data: branchDetail } = useCompanyBranchDetailQuery(branchId, !authLoading);
  
  const { data: geofencesQueryResult, isLoading: isGeofencesLoading, error } = useGeofencesQuery(
    queryParams,
    !authLoading
  );

  const deleteGeofenceMutation = useDeleteGeofenceMutation();
  const geofencesList = geofencesQueryResult?.data || [];

  useEffect(() => {
    if (geofencesQueryResult?.meta) {
      setPaginationMeta(geofencesQueryResult.meta);
    }
  }, [geofencesQueryResult, setPaginationMeta]);

  const handleEditGeofence = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/branches/${branchId}/geofences/${id}/edit?company_id=${queryCompanyId}` : `/dashboard/company/branches/${branchId}/geofences/${id}/edit`);
  };

  const handleDeleteGeofence = (target: Geofence) => {
    setGeofenceToDelete(target);
    showAlert({
      title: "Hapus Titik Geofence",
      message: `Apakah Anda yakin ingin menghapus geofence '${target.name || "Titik Utama"}'? Siswa tidak akan bisa melakukan presensi di radius ini lagi.`,
      variant: "danger",
      confirmText: "Hapus Geofence",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!geofenceToDelete) return;
    try {
      await deleteGeofenceMutation.mutateAsync(geofenceToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus geofence:", err);
    } finally {
      closeAlert();
      setGeofenceToDelete(null);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${queryCompanyId}` : "/dashboard/company/branches")}
            className="flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            Kembali ke Daftar Cabang
          </Button>
        </div>

        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
          isLoading={deleteGeofenceMutation.isPending}
        />

        <PageHeader
          title={`Geofence Cabang: ${branchDetail?.name || "Memuat..."}`}
          subtitle="Kelola titik koordinat dan radius (geofence) presensi untuk cabang ini. Siswa magang hanya bisa presensi di dalam area radius yang Anda tentukan."
          icon={MapPin}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                size="md"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches/${branchId}/geofences/create?company_id=${queryCompanyId}` : `/dashboard/company/branches/${branchId}/geofences/create`)}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <PlusCircle size={14} />
                Tambah Geofence
              </Button>
            </PermissionGate>
          }
        />

        <div className="rounded-lg border border-border bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full">
              <SearchInput
                placeholder="Cari nama titik geofence..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <GeofencesTableComponent
            geofences={geofencesList}
            isLoading={isGeofencesLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={handleEditGeofence}
            onDelete={handleDeleteGeofence}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={geofencesList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
            isLoading={isGeofencesLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
