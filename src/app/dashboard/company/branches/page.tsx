"use client";

import { useEffect, useState, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";

import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { ArrowLeft, Building2, PlusCircle, MapPin, ShieldAlert, RefreshCw } from "lucide-react";
import { BranchesTableComponent } from "./_components/BranchesTableComponent";
import { CompanyBranch, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal } from "@/hooks";

import { TablePagination } from "@/components/ui/Table";
import { useCompanyBranchesQuery, useCompanyBranchDetailQuery } from "@/hooks/queries/company/branchesQueries";
import { useDeleteCompanyBranchMutation } from "@/hooks/mutations/company/branchesMutations";

export default function CompanyBranchesPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();

  const router = useRouter();
  const searchParams = useSearchParams();

  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;
  const companyId = queryCompanyId ? Number(queryCompanyId) : undefined;

  const linkedCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompanyRole = hasRoleType("company");

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const { data: branchDetail, isLoading: isBranchDetailLoading } = useCompanyBranchDetailQuery(
    selectedBranchId,
    Boolean(selectedBranchId)
  );

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [branchToDelete, setBranchToDelete] = useState<CompanyBranch | null>(null);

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
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (companyId) p.company_id = companyId;
    return p;
  }, [currentPage, perPage, debouncedSearch, companyId]);

  const { data: branchesQueryResult, isLoading: isBranchesLoading, error } = useCompanyBranchesQuery(
    queryParams,
    !authLoading && (!isSchoolManagement || Boolean(companyId))
  );

  const deleteBranchMutation = useDeleteCompanyBranchMutation();

  const branchesList = branchesQueryResult?.data || [];

  useEffect(() => {
    if (branchesQueryResult?.meta) {
      setPaginationMeta(branchesQueryResult.meta);
    }
  }, [branchesQueryResult, setPaginationMeta]);

  const handleEditBranch = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/branches/${id}/edit?company_id=${companyId}` : `/dashboard/company/branches/${id}/edit`);
  };

  const handleGeofence = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/branches/${id}/geofences?company_id=${companyId}` : `/dashboard/company/branches/${id}/geofences`);
  };

  const handleDeleteBranch = (targetBranch: CompanyBranch) => {
    setBranchToDelete(targetBranch);
    showAlert({
      title: "Hapus Kantor Cabang",
      message: `Apakah Anda yakin ingin menghapus kantor cabang '${targetBranch.name}'? Seluruh data koordinat geofence dan presensi terasosiasi akan terpengaruh.`,
      variant: "danger",
      confirmText: "Hapus Cabang",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!branchToDelete) return;
    try {
      await deleteBranchMutation.mutateAsync(branchToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus cabang:", err);
    } finally {
      closeAlert();
      setBranchToDelete(null);
    }
  };

  const getHolidayPolicyLabel = (policy: string) => {
    switch (policy) {
      case "ALL_HOLIDAYS":
        return "Seluruh Hari Libur";
      case "NATIONAL_HOLIDAYS":
        return "Hanya Hari Libur Nasional";
      case "NO_HOLIDAYS":
        return "Tanpa Hari Libur";
      default:
        return policy || "-";
    }
  };

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy-internity">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="teal-internity"
                size="sm"
                onClick={() => router.push("/dashboard/school/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  if (isCompanyRole && !linkedCompanyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy-internity">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Akun Anda belum terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi Admin Sekolah untuk menautkan akun Anda ke instansi perusahaan.
            </p>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        {isSchoolManagement && (
          <div className="flex items-center gap-2 mb-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/school/companies")}
              className="flex items-center gap-1.5"
            >
              <ArrowLeft size={14} />
              Kembali ke Daftar Perusahaan
            </Button>
          </div>
        )}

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
          isLoading={deleteBranchMutation.isPending}
        />

        <PageHeader
          title="Daftar Cabang & Geofence"
          subtitle="Kelola data alamat operasional kantor cabang mitra industri beserta area radius koordinat (geofencing) presensi siswa."
          icon={Building2}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                size="md"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches/create?company_id=${companyId}` : "/dashboard/company/branches/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <PlusCircle size={14} />
                Tambah Kantor Cabang
              </Button>
            </PermissionGate>
          }
        />

        <FilterContainer
          hasActiveFilters={!!searchTerm}
          onReset={() => setSearchTerm("")}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className="sm:col-span-2">
              <SearchInput
                placeholder="Cari nama kantor cabang atau alamat..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <BranchesTableComponent
            branches={branchesList}
            isLoading={isBranchesLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={handleEditBranch}
            onDelete={handleDeleteBranch}
            onDetail={(branch) => setSelectedBranchId(branch.id)}
            onGeofence={handleGeofence}
            getHolidayPolicyLabel={getHolidayPolicyLabel}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={branchesList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
            isLoading={isBranchesLoading}
          />
        </div>

        {selectedBranchId !== null && (
          <Modal
            isOpen={selectedBranchId !== null}
            onClose={() => setSelectedBranchId(null)}
            title="Detail Kantor Cabang & Geofence"
            size="lg"
          >
            {isBranchDetailLoading ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
                <RefreshCw size={24} className="animate-spin text-teal" />
                <span className="text-xs font-medium">Memuat detail kantor cabang...</span>
              </div>
            ) : branchDetail ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Nama Kantor Cabang</span>
                  <span className="text-navy-internity font-bold text-base block">{branchDetail.name}</span>
                </div>

                <div className="space-y-1">
                  <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Alamat Lengkap</span>
                  <span className="text-navy-internity leading-relaxed block">{branchDetail.address || "-"}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Koordinat Latitude</span>
                    <span className="text-navy-internity font-mono block">{branchDetail.latitude || "-"}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Koordinat Longitude</span>
                    <span className="text-navy-internity font-mono block">{branchDetail.longitude || "-"}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Radius Geofence</span>
                    <span className="text-navy-internity font-bold block">{branchDetail.geofence_radius ? `${branchDetail.geofence_radius} meter` : "-"}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Kebijakan Hari Libur</span>
                    <span className="text-navy-internity block">{getHolidayPolicyLabel(branchDetail.holiday_policy || "")}</span>
                  </div>
                </div>

                {branchDetail.latitude && branchDetail.longitude && (
                  <div className="pt-2">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${branchDetail.latitude},${branchDetail.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-primary hover:text-navy-internity font-semibold transition underline text-sm"
                    >
                      <MapPin size={14} />
                      Buka Titik Koordinat di Google Maps
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-500">Data kantor cabang tidak ditemukan.</div>
            )}

            <div className="mt-6 flex justify-end pt-4 border-t border-slate-200">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedBranchId(null)}
                className="cursor-pointer"
              >
                Tutup
              </Button>
            </div>
          </Modal>
        )}
      </div>
    </PermissionGate>
  );
}
