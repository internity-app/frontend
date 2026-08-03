"use client";

import { useState, useEffect, useCallback } from "react";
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
import { guardianService } from "@/services";
import { Guardian } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import GuardianTableComponent from "./_components/GuardianTableComponent";
import GuardianStudentsModal from "./_components/GuardianStudentsModal";

export default function GuardianManagementPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Data Wali Murid & Orang Tua");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);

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

  // Modals
  const {
    isOpen: isStudentsOpen,
    selectedData: selectedGuardian,
    openView: openStudentsModal,
    closeModal: closeStudentsModal,
  } = useModalState<Guardian>();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [guardianToDelete, setGuardianToDelete] = useState<Guardian | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch Guardians list
  const fetchGuardians = useCallback(async () => {
    if (authLoading) return;
    try {
      setIsLoading(true);
      const params: Record<string, any> = {
        page: currentPage,
        per_page: perPage,
      };
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await guardianService.getGuardians(params);
      const data = res.data?.data || res.data || [];
      const responseMeta = res.data?.meta;

      setGuardians(Array.isArray(data) ? data : []);
      const meta = responseMeta || {
        current_page: currentPage,
        last_page: 1,
        total: Array.isArray(data) ? data.length : 0,
        per_page: perPage,
      };
      setPaginationMeta(meta);
    } catch (err) {
      console.error("Gagal memuat data wali murid:", err);
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, currentPage, perPage, debouncedSearch, setPaginationMeta]);

  useEffect(() => {
    fetchGuardians();
  }, [fetchGuardians]);

  const handleDeleteRequest = (guardian: Guardian) => {
    setGuardianToDelete(guardian);
    const name = guardian.full_name || guardian.user?.full_name || "Wali";
    showAlert({
      title: "Konfirmasi Hapus Data Wali Murid",
      message: `Apakah Anda yakin ingin menghapus wali murid ${name}? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Wali",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!guardianToDelete) return;
    try {
      setIsDeleting(true);
      await guardianService.deleteGuardian(guardianToDelete.id);
      closeAlert();
      fetchGuardians();
    } catch (err) {
      console.error("Gagal menghapus data wali:", err);
    } finally {
      setIsDeleting(false);
      setGuardianToDelete(null);
    }
  };

  return (
    <PermissionGate permission="guardians:read">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Data Wali Murid & Orang Tua"
          subtitle="Kelola profil akun orang tua/wali siswa PKL dan relasi anak bimbingan."
          icon={Users}
          action={
            <PermissionGate permission="guardians:create">
              <Link href="/dashboard/guardians/create">
                <Button variant="solid" size="md" className="gap-2">
                  <Plus size={16} />
                  Tambah Wali Murid
                </Button>
              </Link>
            </PermissionGate>
          }
        />

        {/* Search Filter */}
        <div className="bg-white border border-border rounded-lg p-4 shadow-sm w-full">
          <SearchInput
            placeholder="Cari nama wali, email, atau no HP..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        {/* Table Container */}
        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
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

        {/* Modal Konfirmasi Hapus */}
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={handleDeleteConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          isLoading={isDeleting}
        />
      </div>
    </PermissionGate>
  );
}
