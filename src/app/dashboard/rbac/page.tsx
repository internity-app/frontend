"use client";

import { useEffect, useState, useMemo } from "react";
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
import { RbacCardComponent } from "./_components/RbacCardComponent";
import { RoleAdmin } from "@/types";
import { usePagination } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { useRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useDeleteRoleMutation } from "@/hooks/mutations/useRbacMutations";

export default function RbacPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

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

  const canRead = hasPermission("rbac:read");
  const canCreate = hasPermission("rbac:create");
  const canDelete = hasPermission("rbac:delete");

  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, goToPage, setPerPage, setPaginationMeta } = usePagination();

  // Sync title
  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // Query Params
  const queryParams = useMemo(() => ({ page, per_page: perPage }), [page, perPage]);

  // TanStack Queries & Mutations
  const { data: rolesQueryResult, isLoading: isLoadingRoles } = useRolesQuery(queryParams);
  const deleteRoleMutation = useDeleteRoleMutation();

  const roles = (rolesQueryResult?.data || []) as RoleAdmin[];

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

    setAlertConfig({
      isOpen: true,
      title: "Hapus Peran Pengguna",
      message: `Apakah Anda yakin ingin menghapus peran '${role.name}'? Seluruh pemetaan izin otorisasi untuk peran ini akan dihapus permanen.`,
      type: "error",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteRoleMutation.mutateAsync(role.id);
        } catch (err: unknown) {
          console.error("Failed to delete role:", err);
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

        <div className="space-y-4">
          <RbacCardComponent
            roles={roles}
            canDelete={canDelete}
            onEdit={(role) => router.push(`/dashboard/rbac/${role.id}`)}
            onDelete={handleDeleteRole}
          />
          <div className="bg-white border border-zinc-200 rounded-lg shadow-sm">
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
      </div>
    </PermissionGate>
  );
}
