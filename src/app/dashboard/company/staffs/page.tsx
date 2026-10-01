"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import { Users, Plus, ShieldAlert, ArrowLeft } from "lucide-react";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import PermissionGate from "@/components/auth/PermissionGate";
import { StaffsTableComponent } from "./_components/StaffsTableComponent";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal } from "@/hooks";
import { useDebounce } from "@/hooks/useDebounce";
import { QueryParams, CompanySupervisor, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { useCompanyStaffsQuery } from "@/hooks/queries/company/supervisorsQueries";
import { useDeleteCompanyStaffMutation } from "@/hooks/mutations/company/supervisorsMutations";

export default function StaffListPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const linkedCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompanyRole = hasRoleType("company");

  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [staffToDelete, setStaffToDelete] = useState<CompanySupervisor | number | string | null>(null);

  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;
  const effectiveCompanyId = queryCompanyId ? String(queryCompanyId) : "";

  const {
    currentPage,
    lastPage,
    total,
    perPage,
    setPerPage,
    goToPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("company-staffs:read");
  const canCreate = hasPermission("company-staffs:create");
  const canUpdate = hasPermission("company-staffs:update");
  const canDelete = hasPermission("company-staffs:delete");

  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  const staffParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveCompanyId) p.company_id = effectiveCompanyId;
    return p;
  }, [currentPage, perPage, debouncedSearch, effectiveCompanyId]);

  const { data: staffsQueryResult, isLoading, error: staffsQueryError } = useCompanyStaffsQuery(
    staffParams,
    !authLoading && (!isSchoolManagement || Boolean(effectiveCompanyId))
  );

  const deleteStaffMutation = useDeleteCompanyStaffMutation();

  const staffs = (staffsQueryResult?.data || []) as CompanySupervisor[];

  useEffect(() => {
    if (staffsQueryResult?.meta) {
      setPaginationMeta(staffsQueryResult.meta);
    }
  }, [staffsQueryResult, setPaginationMeta]);

  const handleDeleteRequest = (staff: CompanySupervisor | number | string) => {
    setStaffToDelete(staff);
    showAlert({
      title: "Konfirmasi Hapus Staf",
      message: "Apakah Anda yakin ingin menghapus data staf pembimbing perusahaan ini? Tindakan ini tidak dapat dibatalkan.",
      variant: "danger",
      confirmText: "Hapus Staf",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!staffToDelete) return;
    const idToDel = typeof staffToDelete === "object" ? staffToDelete.id : staffToDelete;
    try {
      await deleteStaffMutation.mutateAsync(idToDel);
    } catch (err: unknown) {
      console.error("Gagal menghapus staf:", err);
    } finally {
      closeAlert();
      setStaffToDelete(null);
    }
  };

  if (isSchoolManagement && !effectiveCompanyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy-internity">Pilih Perusahaan Mitra Terlebih Dahulu</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Silakan pilih perusahaan mitra yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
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
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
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
      <div className="space-y-6 w-full animate-in fade-in duration-200">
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
          isLoading={deleteStaffMutation.isPending}
        />

        <PageHeader
          title="Staf Pembimbing"
          subtitle="Kelola data akun dan penugasan staf pembimbing perusahaan mitra."
          icon={Users}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                size="md"
                onClick={() => {
                  const targetUrl = effectiveCompanyId
                    ? `/dashboard/company/staffs/create?company_id=${effectiveCompanyId}`
                    : `/dashboard/company/staffs/create`;
                  router.push(targetUrl);
                }}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <Plus size={14} />
                Tambah Staf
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
                placeholder="Cari nama, email, atau jabatan staf pembimbing..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          <StaffsTableComponent
            staffs={staffs}
            isLoading={isLoading}
            error={staffsQueryError as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            showCompanyColumn={isSchoolManagement && !effectiveCompanyId}
            onEdit={(staff) => {
              router.push(`/dashboard/company/staffs/${staff.id}/edit${effectiveCompanyId ? `?company_id=${effectiveCompanyId}` : ""}`);
            }}
            onDelete={(id) => handleDeleteRequest(id)}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={staffs.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}