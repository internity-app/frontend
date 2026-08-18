"use client";

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { toast } from "@/lib/toast";
import { Shield, Users, Plus, KeyRound } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { RbacTableComponent } from "./_components/RbacTableComponent";
import { RoleAdmin, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { useAlertModal } from "@/hooks";
import { useRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useDeleteRoleMutation } from "@/hooks/mutations/useRbacMutations";

export default function RbacPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const canRead = hasPermission("rbac:read");
  const canCreate = hasPermission("rbac:create");
  const canUpdate = hasPermission("rbac:update");
  const canDelete = hasPermission("rbac:delete");

  // TanStack Queries & Mutations
  const { data: rolesQueryResult, isLoading: isLoadingRoles, error: rolesError } = useRolesQuery();
  const deleteRoleMutation = useDeleteRoleMutation();

  const roles: RoleAdmin[] = rolesQueryResult?.data || [];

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
                onClick={() => router.push("/dashboard/system/rbac/create")}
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
          <StatCard title="Total Peran" value={`${roles.length} Peran`} icon={Shield} />
          <StatCard title="Modul Sistem" value="36 Modul" icon={KeyRound} />
          <StatCard title="Proteksi Sesi" value="Aktif (RBAC)" icon={Users} />
        </div>

        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden relative">
          <RbacTableComponent
            roles={roles}
            isLoading={isLoadingRoles}
            error={rolesError as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(role) => router.push(`/dashboard/system/rbac/${role.id}`)}
            onDelete={handleDeleteRole}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
