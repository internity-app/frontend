"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";

import { useRouter } from "next/navigation";
import { useDebounce, usePagination, useAlertModal, useModalState } from "@/hooks";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
const UserDetailModal = dynamic(() => import("./_components/UserDetailModal"), { ssr: false });
import { UsersTableComponent } from "./_components/UsersTableComponent";
import { User, Role, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { TablePagination } from "@/components/ui/Table";
import { Users, UserPlus, ShieldAlert } from "lucide-react";
import { useUsersQuery } from "@/hooks/queries/useUserQueries";
import { useAssignableRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useDeleteUserMutation } from "@/hooks/mutations/useUserMutations";

export default function UsersPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const { currentPage, perPage, total, lastPage, goToPage, setPerPage, setPaginationMeta } = usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const {
    selectedData: selectedUserDetailId,
    openView: openDetailModal,
    closeModal: closeDetailModal,
  } = useModalState<number>();

  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  const canCreate = hasPermission("school-users:create") || hasPermission("companies:create") || hasPermission("rbac:create");
  const canUpdate = hasPermission("school-users:update") || hasPermission("companies:update") || hasPermission("rbac:create");
  const canDelete = hasPermission("school-users:delete") || hasPermission("rbac:delete");
  const canRead = canCreate || canUpdate || canDelete || hasPermission("school-users:read") || hasPermission("companies:read") || hasPermission("rbac:read");


  const queryParams = useMemo(() => {
    const p: QueryParams = { page: currentPage, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (filterRoleId) p.role_id = filterRoleId;
    return p;
  }, [currentPage, perPage, debouncedSearch, filterRoleId]);

  const { data: usersQueryResult, isLoading: isUsersLoading, error: usersError } = useUsersQuery(queryParams);
  const { data: roles = [] } = useAssignableRolesQuery();
  const deleteUserMutation = useDeleteUserMutation();

  const usersList = usersQueryResult?.data || [];

  useEffect(() => {
    if (usersQueryResult?.meta) {
      setPaginationMeta(usersQueryResult.meta);
    }
  }, [usersQueryResult, setPaginationMeta]);

  const handleEditUser = (targetUser: User) => {
    router.push(`/dashboard/system/users/${targetUser.id}/edit`);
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

        <PageHeader
          title="Manajemen Users"
          subtitle="Kelola seluruh kredensial dan akun pengguna sistem secara terpusat (Khusus Super Admin)."
          icon={Users}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/system/users/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm cursor-pointer"
              >
                <UserPlus size={14} />
                Tambah Pengguna Baru
              </Button>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Pengguna" value={total} icon={Users} />
          <StatCard title="Peran Terdefinisi" value={roles.length} icon={ShieldAlert} />
        </div>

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

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <UsersTableComponent
            users={usersList}
            isLoading={isUsersLoading}
            error={usersError as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={currentPage}
            perPage={perPage}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
            onDetail={(user) => openDetailModal(user.id)}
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

        <UserDetailModal
          userId={selectedUserDetailId}
          onClose={closeDetailModal}
        />
      </div>
    </PermissionGate>
  );
}
