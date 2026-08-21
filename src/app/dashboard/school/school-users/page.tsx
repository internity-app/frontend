"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";

import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
const SchoolUserDetailModal = dynamic(() => import("./_components/SchoolUserDetailModal"), { ssr: false });
import { SchoolUsersTableComponent } from "./_components/SchoolUsersTableComponent";
import { User, Role, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal, useModalState } from "@/hooks";

import { TablePagination } from "@/components/ui/Table";
import { Building2, UserPlus, ShieldCheck, Users, RefreshCw } from "lucide-react";
import { useSchoolUsersQuery, useSchoolRolesQuery } from "@/hooks/queries/useSchoolUserQueries";
import { useDeleteSchoolUserMutation } from "@/hooks/mutations/useSchoolUserMutations";

export default function SchoolUsersPage() {
  const { hasPermission } = useAuthStore();

  const router = useRouter();

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  const detailModal = useModalState<number>();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, setCurrentPage]);

  const canRead = hasPermission("school-users:read");
  const canCreate = hasPermission("school-users:create");
  const canUpdate = hasPermission("school-users:update");
  const canDelete = hasPermission("school-users:delete");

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

  const { data: usersQueryResult, isLoading: isUsersLoading, error: usersError } = useSchoolUsersQuery(queryParams);
  const { data: schoolRolesData = [] } = useSchoolRolesQuery();
  const deleteSchoolUserMutation = useDeleteSchoolUserMutation();

  const usersList = usersQueryResult?.data || [];

  useEffect(() => {
    if (usersQueryResult?.meta) {
      setPaginationMeta(usersQueryResult.meta);
    }
  }, [usersQueryResult, setPaginationMeta]);

  const handleEditUser = (targetUser: User) => {
    router.push(`/dashboard/school/school-users/${targetUser.id}/edit`);
  };

  const handleDeleteUser = (targetUser: User) => {
    showAlert({
      title: "Hapus Akun Staf Sekolah",
      message: `Apakah Anda yakin ingin menghapus akun staf '${targetUser.full_name}'? Tindakan ini akan menonaktifkan akses staf secara permanen.`,
      variant: "danger",
      confirmText: "Hapus Staf",
      showCancel: true,
      onConfirm: async () => {
        if (!targetUser) return;
        try {
          await deleteSchoolUserMutation.mutateAsync(targetUser.id);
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
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteSchoolUserMutation.isPending}
        />

        <PageHeader
          title="Manajemen Sekolah"
          subtitle="Kelola kredensial pengguna dan staf pembimbing sekolah, alokasi peran operasional, serta wewenang tugas sekolah."
          icon={Building2}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/school/school-users/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-2xs"
              >
                <UserPlus size={14} />
                Tambah Staf Sekolah
              </Button>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Staf Sekolah" value={total} icon={Users} />
          <StatCard title="Peran Tipe Sekolah" value={schoolRolesData.length} icon={ShieldCheck} />
        </div>

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm mb-4 flex flex-col md:flex-row gap-4 md:items-center">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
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
          {(searchTerm || filterRoleId) && (
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm("");
                setFilterRoleId("");
                setCurrentPage(1);
              }}
              className="shrink-0 w-full md:w-auto flex justify-center items-center h-10"
            >
              <RefreshCw size={14} className="mr-2" />
              Reset Filter
            </Button>
          )}
        </div>

        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
          <SchoolUsersTableComponent
            users={usersList}
            isLoading={isUsersLoading}
            error={usersError as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={currentPage}
            perPage={perPage}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
            onDetail={(user) => detailModal.openView(user.id)}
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

        <SchoolUserDetailModal
          userId={detailModal.selectedData}
          onClose={detailModal.closeModal}
        />
      </div>
    </PermissionGate>
  );
}
