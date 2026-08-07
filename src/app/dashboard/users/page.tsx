"use client";

import { useEffect, useState, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce, usePagination, useAlertModal, useModalState } from "@/hooks";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import UserDetailModal from "./_components/UserDetailModal";
import { UsersTableComponent } from "./_components/UsersTableComponent";
import { User, Role } from "@/types";
import { formatJoinedDate } from "@/lib/utils";
import { TablePagination } from "@/components/ui/Table";
import { Users, UserPlus, ShieldAlert } from "lucide-react";
import { useUsersQuery, useAssignableRolesQuery } from "@/hooks/queries/useUserQueries";
import { useDeleteUserMutation } from "@/hooks/mutations/useUserMutations";

export default function UsersPage() {
  const { hasRole } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, total, lastPage, goToPage, setPerPage, setPaginationMeta } = usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  // Alert Modal Hook
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  // Detail Modal State using custom useModalState hook
  const {
    selectedData: selectedUserDetail,
    openView: openDetailModal,
    closeModal: closeDetailModal,
  } = useModalState<User>();

  // Reset to page 1 on search change
  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin;
  const canCreate = isSuperAdmin;
  const canUpdate = isSuperAdmin;
  const canDelete = isSuperAdmin;

  // Sync title
  useEffect(() => {
    setHeaderTitle("Manajemen Users");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Query Params
  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page: currentPage, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (filterRoleId) p.role_id = filterRoleId;
    return p;
  }, [currentPage, perPage, debouncedSearch, filterRoleId]);

  // TanStack Queries & Mutations
  const { data: usersQueryResult, isLoading: isUsersLoading } = useUsersQuery(queryParams);
  const { data: roles = [] } = useAssignableRolesQuery();
  const deleteUserMutation = useDeleteUserMutation();

  const usersList = usersQueryResult?.data || [];

  useEffect(() => {
    if (usersQueryResult?.meta) {
      setPaginationMeta(usersQueryResult.meta);
    }
  }, [usersQueryResult, setPaginationMeta]);

  const handleEditUser = (targetUser: User) => {
    router.push(`/dashboard/users/${targetUser.id}/edit`);
  };

  const handleDeleteUser = (targetUser: User) => {
    showAlert({
      title: "Hapus Akun Pengguna",
      message: `Apakah Anda yakin ingin menghapus akun '${targetUser.full_name}'? Tindakan ini akan menonaktifkan akses pengguna secara permanen.`,
      variant: "danger",
      showCancel: true,
      confirmText: "Ya, Hapus",
      cancelText: "Batal",
      onConfirm: async () => {
        try {
          await deleteUserMutation.mutateAsync(targetUser.id);
        } catch (err: unknown) {
          console.error("Gagal menghapus pengguna:", err);
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteUserMutation.isPending}
        />

        {/* Header Halaman */}
        <PageHeader
          title="Manajemen Users"
          subtitle="Kelola seluruh kredensial dan akun pengguna sistem secara terpusat (Khusus Super Admin)."
          icon={Users}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/users/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm cursor-pointer"
              >
                <UserPlus size={14} />
                Tambah Pengguna Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* Grid Statistik Ringkas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Pengguna" value={total} icon={Users} />
          <StatCard title="Peran Terdefinisi" value={roles.length} icon={ShieldAlert} />
        </div>

        {/* Panel Pencarian & Filter */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 flex-1">
            <SearchInput
              placeholder="Cari nama, email, username..."
              value={searchTerm}
              onChange={setSearchTerm}
            />

            <div>
              <Select
                value={filterRoleId}
                onChange={(e) => {
                  setFilterRoleId(e.target.value);
                  goToPage(1);
                }}
                options={[
                  { value: "", label: "Semua Peran / Role" },
                  ...roles.map((r: Role) => ({ value: String(r.id), label: r.name })),
                ]}
              />
            </div>
          </div>
        </div>

        {/* Card Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <UsersTableComponent
            users={usersList}
            isLoading={isUsersLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={currentPage}
            perPage={perPage}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
            onDetail={openDetailModal}
            formatJoinedDate={formatJoinedDate}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={usersList.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isUsersLoading}
          />
        </div>

        {/* User Detail Modal */}
        <UserDetailModal
          user={selectedUserDetail}
          onClose={closeDetailModal}
        />
      </div>
    </PermissionGate>
  );
}
