"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import { Users, Plus, ShieldAlert, ArrowLeft } from "lucide-react";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import PermissionGate from "@/components/auth/PermissionGate";
import { StaffsTableComponent } from "./_components/StaffsTableComponent";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal } from "@/hooks";
import { useDebounce } from "@/hooks/useDebounce";
import { QueryParams, CompanySupervisor } from "@/types";
import { useCompanyStaffsQuery } from "@/hooks/queries/useCompanyQueries";
import { useDeleteCompanyStaffMutation } from "@/hooks/mutations/useCompanyMutations";

export default function StaffListPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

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

  // Sync title
  useEffect(() => {
    setHeaderTitle("Staf Pembimbing");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Reset page on search change
  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  // Query parameters for staff list
  const staffParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveCompanyId) p.company_id = effectiveCompanyId;
    return p;
  }, [currentPage, perPage, debouncedSearch, effectiveCompanyId]);

  const { data: staffsQueryResult, isLoading } = useCompanyStaffsQuery(
    staffParams,
    !authLoading && (!isSchoolManagement || Boolean(effectiveCompanyId))
  );

  const deleteStaffMutation = useDeleteCompanyStaffMutation();

  const staffs = (staffsQueryResult?.data || []) as unknown as Record<string, unknown>[];

  useEffect(() => {
    if (staffsQueryResult?.meta) {
      setPaginationMeta(staffsQueryResult.meta);
    }
  }, [staffsQueryResult, setPaginationMeta]);

  // Delete handler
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
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Perusahaan Mitra Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Silakan pilih perusahaan mitra yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="solid"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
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
              onClick={() => router.push("/dashboard/companies")}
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
                variant="solid"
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

        {/* Search Input */}
        <div className="rounded-lg border border-border bg-white p-4 shadow-sm">
          <SearchInput
            placeholder="Cari nama, email, atau jabatan staf pembimbing..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>

        {/* Table Section */}
        <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-text-muted text-sm">
              Memuat daftar staf pembimbing...
            </div>
          ) : staffs.length === 0 ? (
            <div className="p-12 text-center text-text-muted">
              <Users className="mx-auto h-12 w-12 text-zinc-300 mb-3" />
              <p className="font-semibold text-base text-navy">Belum Ada Staf Pembimbing</p>
              <p className="text-sm text-text-muted mt-1">
                {effectiveCompanyId
                  ? "Tidak ada data staf pembimbing terdaftar untuk perusahaan ini."
                  : "Belum ada data staf pembimbing perusahaan dalam sistem."}
              </p>
            </div>
          ) : (
            <>
              <StaffsTableComponent
                staffs={staffs}
                canUpdate={canUpdate}
                canDelete={canDelete}
                showCompanyColumn={isSchoolManagement && !effectiveCompanyId}
                onEdit={(staff) => {
                  const rec = staff as Record<string, unknown>;
                  router.push(`/dashboard/company/staffs/${rec.id}/edit${effectiveCompanyId ? `?company_id=${effectiveCompanyId}` : ""}`);
                }}
                onDelete={(id) => handleDeleteRequest(id)}
              />

              {staffs.length > 0 && (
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
              )}
            </>
          )}
        </div>
      </div>
    </PermissionGate>
  );
}