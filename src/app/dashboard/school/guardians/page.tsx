"use client";
import dynamic from "next/dynamic";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Users,  Save } from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { usePagination, useDebounce, useAlertModal, useModalState } from "@/hooks";
import { Guardian, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import GuardianTableComponent from "./_components/GuardianTableComponent";
const GuardianStudentsModal = dynamic(() => import("./_components/GuardianStudentsModal"), { ssr: false });
import { useGuardiansQuery } from '@/hooks/queries/school/guardiansQueries';
import { useDeleteGuardianMutation } from '@/hooks/mutations/school/guardiansMutations';

export default function GuardianManagementPage() {
  const { hasPermission } = useAuthStore();


  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const {
    currentPage,
    perPage,
    total,
    lastPage,
    goToPage,
    setPerPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  const {
    isOpen: isStudentsOpen,
    selectedData: selectedGuardian,
    openView: openStudentsModal,
    closeModal: closeStudentsModal,
  } = useModalState<Guardian>();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  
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

  const { data: guardiansQueryResult, isLoading, error } = useGuardiansQuery(queryParams);
  const deleteGuardianMutation = useDeleteGuardianMutation();

  const guardians = guardiansQueryResult?.data || [];

  useEffect(() => {
    if (guardiansQueryResult?.meta) {
      setPaginationMeta(guardiansQueryResult.meta);
    }
  }, [guardiansQueryResult, setPaginationMeta]);

  const handleDeleteRequest = (guardian: Guardian) => {
    const name = guardian.full_name || "Wali";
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
        } finally {
          closeAlert();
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
              <Link href="/dashboard/school/guardians/create">
                <Button variant="teal-internity" className="gap-2 shadow-2xs">
                  <Save size={14} />
                  Tambah Wali Murid
                </Button>
              </Link>
            </PermissionGate>
          }
        />

        <FilterContainer
          hasActiveFilters={Boolean(searchQuery)}
          onReset={() => setSearchQuery("")}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className="sm:col-span-2">
              <SearchInput
                placeholder="Cari nama wali, email, atau no HP..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <GuardianTableComponent
            guardians={guardians}
            isLoading={isLoading}
            onViewStudents={openStudentsModal}
            onDeleteClick={handleDeleteRequest}
            hasPermission={hasPermission}
            error={error as AxiosError<ApiErrorResponse> | null}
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

        <GuardianStudentsModal
          guardian={selectedGuardian}
          isOpen={isStudentsOpen}
          onClose={closeStudentsModal}
        />
      </div>
    </PermissionGate>
  );
}

