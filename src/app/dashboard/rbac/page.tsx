"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { toast } from "@/lib/toast";
import { Shield, Users, RefreshCw, AlertCircle, Plus, KeyRound } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { RbacCardComponent } from "./_components/RbacCardComponent";
import { userService } from "@/services";
import { RoleAdmin, PaginatedMeta } from "@/types";
import { usePagination } from "@/hooks";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { TablePagination } from "@/components/ui/Table";

function extractArrayData<T>(payload: unknown): T[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload as T[];
  if (typeof payload === "object" && "data" in payload && Array.isArray((payload as { data: unknown }).data)) {
    return (payload as { data: T[] }).data;
  }
  return [];
}

export default function RbacPage() {
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  
  const [errorMsg, setErrorMsg] = useState("");
  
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
    onConfirm: () => {}
  });

  const canRead = hasRole("Super Admin") || hasPermission("rbac:read");
  const canCreate = hasRole("Super Admin") || hasPermission("rbac:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("rbac:update");
  const canDelete = hasRole("Super Admin") || hasPermission("rbac:delete");

  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [pagination, setPagination] = useState<PaginatedMeta>({ current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE });

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg);
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [roles, setRoles] = useState<RoleAdmin[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);

  const fetchRoles = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingRoles(true);
      setErrorMsg("");
      const res = await userService.getRoles({ page, per_page: perPage });
      const fetchedData = extractArrayData<RoleAdmin>(res.data);
      const meta = (res.data as { meta?: PaginatedMeta })?.meta || {
        current_page: page,
        last_page: 1,
        total: fetchedData.length,
        per_page: perPage
      };
      setRoles(fetchedData);
      setPagination(meta);
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message || "Gagal memuat peran pengguna.");
    } finally {
      setIsLoadingRoles(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, [authLoading, page, perPage]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= (pagination.last_page || 1)) {
      setPage(newPage);
    }
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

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
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await userService.deleteRole(role.id);
          toast.success("Peran pengguna berhasil dihapus dari sistem.");
          fetchRoles();
        } catch (err: unknown) {
          console.error("Failed to delete role:", err);
          toast.error("Gagal menghapus peran. Pastikan tidak ada pengguna yang sedang aktif menggunakan peran ini.");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
          closeAlert();
        }
      }
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">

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
        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <Shield size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Total Peran</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">{roles.length} Peran</span>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <KeyRound size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Modul Sistem</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">35 Modul</span>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <Users size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Proteksi Sesi</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">Aktif (RBAC)</span>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm md:text-base font-semibold text-red-700">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoadingRoles ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2 border border-zinc-200 bg-white rounded-lg shadow-sm">
          <RefreshCw size={28} className="text-zinc-400 animate-spin" />
          <span className="text-sm text-zinc-500 font-bold">Memuat peran pengguna...</span>
        </div>
      ) : (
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
              last_page={pagination.last_page || 1}
              total={pagination.total || roles.length}
              per_page={pagination.per_page || perPage}
              dataCount={roles.length}
              onPageChange={handlePageChange}
              onPerPageChange={setPerPage}
              isLoading={authLoading}
            />
          </div>
        </div>
      )}

    </div>
    </PermissionGate>
  );
}
