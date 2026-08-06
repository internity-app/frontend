"use client";

import { useEffect, useState, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import UserDetailModal from "./_components/UserDetailModal";
import { UsersTableComponent } from "./_components/UsersTableComponent";
import { User, Role } from "@/types";
import { usePagination } from "@/hooks";
import { formatJoinedDate } from "@/lib/utils";
import { TablePagination } from "@/components/ui/Table";
import { Users, UserPlus, ShieldAlert } from "lucide-react";
import { useUsersQuery, useAssignableRolesQuery } from "@/hooks/queries/useUserQueries";
import { useDeleteUserMutation } from "@/hooks/mutations/useUserMutations";

export default function UsersPage() {
  const { hasRole } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Pagination & Filter States
  const { currentPage, perPage, total, lastPage, goToPage, setPerPage, setPaginationMeta } = usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedUserDetail, setSelectedUserDetail] = useState<User | null>(null);

  // Reset to page 1 on search change
  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "info" | "success" | "error" | "warning";
    showCancel: boolean;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    showCancel: false,
    onConfirm: () => {},
  });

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

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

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
    setAlertConfig({
      isOpen: true,
      title: "Hapus Akun Pengguna",
      message: `Apakah Anda yakin ingin menghapus akun '${targetUser.full_name}'? Tindakan ini akan menonaktifkan akses pengguna secara permanen.`,
      type: "error",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteUserMutation.mutateAsync(targetUser.id);
        } catch (err: unknown) {
          console.error("Failed to delete user:", err);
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
          type={alertConfig.type}
          showCancel={alertConfig.showCancel}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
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
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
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
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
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
        <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
          <UsersTableComponent
            users={usersList}
            isLoading={isUsersLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={currentPage}
            perPage={perPage}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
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
          onClose={() => setSelectedUserDetail(null)}
        />
      </div>
    </PermissionGate>
  );
}
