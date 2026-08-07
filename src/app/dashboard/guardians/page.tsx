"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Users, Plus } from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { usePagination, useDebounce, useAlertModal, useModalState } from "@/hooks";
import { Guardian, QueryParams } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import GuardianTableComponent from "./_components/GuardianTableComponent";
import GuardianStudentsModal from "./_components/GuardianStudentsModal";
import { useGuardiansQuery } from "@/hooks/queries/useGuardianQueries";
import { useDeleteGuardianMutation } from "@/hooks/mutations/useGuardianMutations";

export default function GuardianManagementPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Data Wali Murid & Orang Tua");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  // Pagination hook
  const {
    currentPage,
    perPage,
    total,
    lastPage,
    goToPage,
    setPerPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Reset to page 1 on search change
  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  // Modals
  const {
    isOpen: isStudentsOpen,
    selectedData: selectedGuardian,
    openView: openStudentsModal,
    closeModal: closeStudentsModal,
  } = useModalState<Guardian>();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [guardianToDelete, setGuardianToDelete] = useState<Guardian | null>(null);

  const canRead = hasPermission("guardians:read");
  const canCreate = hasPermission("guardians:create");

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [currentPage, perPage, debouncedSearch]);

  const { data: guardiansQueryResult, isLoading } = useGuardiansQuery(queryParams);
  const deleteGuardianMutation = useDeleteGuardianMutation();

  const guardians = guardiansQueryResult?.data || [];

  useEffect(() => {
    if (guardiansQueryResult?.meta) {
      setPaginationMeta(guardiansQueryResult.meta);
    }
  }, [guardiansQueryResult, setPaginationMeta]);

  const handleDeleteRequest = (guardian: Guardian) => {
    setGuardianToDelete(guardian);
    const name = guardian.full_name || guardian.user?.full_name || "Wali";
    showAlert({
      title: "Konfirmasi Hapus Data Wali Murid",
      message: `Apakah Anda yakin ingin menghapus data wali murid '${name}'? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Wali",
      showCancel: true,
      onConfirm: async () => {
        if (!guardian) return;
        try {
          await deleteGuardianMutation.mutateAsync(guardian.id);
        } catch {
          // Handled by TanStack Query & Axios Interceptor
        } finally {
          closeAlert();
          setGuardianToDelete(null);
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={alertConfig.onConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          isLoading={deleteGuardianMutation.isPending}
        />

        <PageHeader
          title="Data Wali Murid & Orang Tua"
          subtitle="Kelola profil akun orang tua/wali siswa PKL dan relasi anak bimbingan."
          icon={Users}
          action={
            <PermissionGate canAccess={canCreate}>
              <Link href="/dashboard/guardians/create">
                <Button variant="solid" size="md" className="gap-2 shadow-2xs">
                  <Plus size={16} />
                  Tambah Wali Murid
                </Button>
              </Link>
            </PermissionGate>
          }
        />

        {/* Search Filter */}
        <div className="bg-white border border-border rounded-lg p-4 shadow-2xs w-full">
          <SearchInput
            placeholder="Cari nama wali, email, atau no HP..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        {/* Table Container */}
        <div className="bg-white border border-border rounded-lg shadow-2xs overflow-hidden">
          <GuardianTableComponent
            guardians={guardians}
            isLoading={isLoading}
            onViewStudents={openStudentsModal}
            onDeleteClick={handleDeleteRequest}
            hasPermission={hasPermission}
          />
          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={guardians.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        {/* Modal Lihat Anak / Siswa Bimbingan */}
        <GuardianStudentsModal
          guardian={selectedGuardian}
          isOpen={isStudentsOpen}
          onClose={closeStudentsModal}
        />
      </div>
    </PermissionGate>
  );
}
