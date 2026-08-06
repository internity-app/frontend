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
import SchoolUserDetailModal from "./_components/SchoolUserDetailModal";
import { SchoolUsersTableComponent } from "./_components/SchoolUsersTableComponent";
import { User, Role, QueryParams } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal } from "@/hooks";
import { formatJoinedDate } from "@/lib/utils";
import { TablePagination } from "@/components/ui/Table";
import { Building2, UserPlus, ShieldCheck, Users } from "lucide-react";
import { useSchoolUsersQuery, useSchoolRolesQuery } from "@/hooks/queries/useSchoolUserQueries";
import { useDeleteSchoolUserMutation } from "@/hooks/mutations/useSchoolUserMutations";

export default function SchoolUsersPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Pagination & Filter States
  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedUserDetail, setSelectedUserDetail] = useState<User | null>(null);

  // Alert Modal
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, setCurrentPage]);

  const canRead = hasPermission("school-users:read");
  const canCreate = hasPermission("school-users:create");
  const canUpdate = hasPermission("school-users:update");
  const canDelete = hasPermission("school-users:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Manajemen Sekolah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
      role_type: "school",
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (filterRoleId) p.role_id = filterRoleId;
    return p;
  }, [currentPage, perPage, debouncedSearch, filterRoleId]);

  const { data: usersQueryResult, isLoading: isUsersLoading } = useSchoolUsersQuery(queryParams);
  const { data: schoolRolesData = [] } = useSchoolRolesQuery();
  const deleteSchoolUserMutation = useDeleteSchoolUserMutation();

  const usersList = usersQueryResult?.data || [];

  useEffect(() => {
    if (usersQueryResult?.meta) {
      setPaginationMeta(usersQueryResult.meta);
    }
  }, [usersQueryResult, setPaginationMeta]);

  const handleEditUser = (targetUser: User) => {
    router.push(`/dashboard/school-users/${targetUser.id}/edit`);
  };

  const handleDeleteUser = (targetUser: User) => {
    setUserToDelete(targetUser);
    showAlert({
      title: "Hapus Akun Staf Sekolah",
      message: `Apakah Anda yakin ingin menghapus akun staf '${targetUser.full_name}'? Tindakan ini akan menonaktifkan akses staf secara permanen.`,
      variant: "danger",
      confirmText: "Hapus Staf",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    try {
      await deleteSchoolUserMutation.mutateAsync(userToDelete.id);
    } catch (err: unknown) {
      console.error("Failed to delete school user:", err);
    } finally {
      closeAlert();
      setUserToDelete(null);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
          onClose={closeAlert}
          isLoading={deleteSchoolUserMutation.isPending}
        />

        {/* Header Halaman */}
        <PageHeader
          title="Manajemen Sekolah"
          subtitle="Kelola kredensial pengguna dan staf pembimbing sekolah, alokasi peran operasional, serta wewenang tugas sekolah."
          icon={Building2}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/school-users/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <UserPlus size={14} />
                Tambah Staf Sekolah
              </Button>
            </PermissionGate>
          }
        />

        {/* Grid Statistik Ringkas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Staf Sekolah" value={total} icon={Users} />
          <StatCard title="Peran Tipe Sekolah" value={schoolRolesData.length} icon={ShieldCheck} />
        </div>

        {/* Panel Pencarian & Filter */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 flex-1">
            <SearchInput
              placeholder="Cari nama, NIP, email staf..."
              value={searchTerm}
              onChange={setSearchTerm}
            />

            <div>
              <Select
                value={filterRoleId}
                onChange={(e) => {
                  setFilterRoleId(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "", label: "Semua Peran Sekolah" },
                  ...schoolRolesData.map((r: Role) => ({ value: String(r.id), label: r.name })),
                ]}
              />
            </div>
          </div>
        </div>

        {/* Card Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <SchoolUsersTableComponent
            users={usersList}
            isLoading={isUsersLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={currentPage}
            perPage={perPage}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
            onDetail={setSelectedUserDetail}
            formatJoinedDate={formatJoinedDate}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={usersList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
            isLoading={isUsersLoading}
          />
        </div>

        {/* User Detail Modal */}
        <SchoolUserDetailModal
          user={selectedUserDetail}
          onClose={() => setSelectedUserDetail(null)}
        />
      </div>
    </PermissionGate>
  );
}
