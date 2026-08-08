"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { toast } from "@/lib/toast";
import { Shield, Users, Plus, KeyRound } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { RbacTableComponent } from "./_components/RbacTableComponent";
import { RoleAdmin } from "@/types";
import { usePagination, useAlertModal } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { useRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useDeleteRoleMutation } from "@/hooks/mutations/useRbacMutations";

export default function RbacPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const canRead = hasPermission("rbac:read");
  const canCreate = hasPermission("rbac:create");
  const canUpdate = hasPermission("rbac:update");
  const canDelete = hasPermission("rbac:delete");

  // State Paginasi Terpusat
  const { currentPage: page, perPage, total, lastPage, goToPage, setPerPage, setPaginationMeta } = usePagination();

  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC)");
  }, [setHeaderTitle]);

  const queryParams = useMemo(() => ({ page, per_page: perPage }), [page, perPage]);

  // TanStack Queries & Mutations
  const { data: rolesQueryResult, isLoading: isLoadingRoles } = useRolesQuery(queryParams);
  const deleteRoleMutation = useDeleteRoleMutation();

  const roles: RoleAdmin[] = rolesQueryResult?.data || [];

  useEffect(() => {
    if (rolesQueryResult?.meta) {
      setPaginationMeta(rolesQueryResult.meta);
    }
  }, [rolesQueryResult, setPaginationMeta]);

  // Aksi hapus peran pengguna
  const handleDeleteRole = (role: RoleAdmin) => {
    if (role.name === "Super Admin") {
      toast.error("Peran 'Super Admin' adalah sistem utama dan tidak dapat dihapus.");
      return;
    }

    showAlert({
      title: "Hapus Peran Pengguna",
      message: `Apakah Anda yakin ingin menghapus peran '${role.name}'? Seluruh pemetaan izin otorisasi untuk peran ini akan dihapus permanen.`,
      variant: "danger",
      showCancel: true,
      confirmText: "Hapus",
      onConfirm: async () => {
        try {
          await deleteRoleMutation.mutateAsync(role.id);
        } catch {
          // Handled by TanStack Query & Axios Interceptor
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
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
        />

        {/* Header Halaman */}
        <PageHeader
          title="Peran Pengguna & Otorisasi"
          subtitle="Kelola peran pengguna dan atur hak perizinan modul otorisasi permissions sistem."
          icon={Shield}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/rbac/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <Plus size={14} />
                Tambah Peran Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* Stat Widgets */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Total Peran" value={`${total || roles.length} Peran`} icon={Shield} />
          <StatCard title="Modul Sistem" value="36 Modul" icon={KeyRound} />
          <StatCard title="Proteksi Sesi" value="Aktif (RBAC)" icon={Users} />
        </div>

        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden relative">
          <RbacTableComponent
            roles={roles}
            isLoading={isLoadingRoles}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={page}
            perPage={perPage}
            onEdit={(role) => router.push(`/dashboard/rbac/${role.id}`)}
            onDelete={handleDeleteRole}
          />
          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total || roles.length}
            per_page={perPage}
            dataCount={roles.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoadingRoles}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
