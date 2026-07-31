"use client";

import React, { useEffect, useState, useRef } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { userService } from "@/services";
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
import { toast } from "@/lib/toast";
import SchoolUserDetailModal from "./_components/SchoolUserDetailModal";
import { SchoolUsersTableComponent } from "./_components/SchoolUsersTableComponent";
import { User, Role, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";
import { formatJoinedDate } from "@/lib/utils";
import { TablePagination } from "@/components/ui/Table";
import { Building2, UserPlus, ShieldCheck, Users } from "lucide-react";

function extractArrayData<T>(payload: unknown): T[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload as T[];
  if (typeof payload === "object" && "data" in payload && Array.isArray((payload as { data: unknown }).data)) {
    return (payload as { data: T[] }).data;
  }
  return [];
}

function extractPaginatedMeta(payload: unknown, currentPage: number, perPage: number, count: number): PaginatedMeta {
  let metaObj: Record<string, unknown> = {};
  if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (rec.meta && typeof rec.meta === "object") {
      metaObj = rec.meta as Record<string, unknown>;
    } else {
      metaObj = rec;
    }
  }

  return {
    current_page: Number(metaObj.current_page || currentPage),
    last_page: Number(metaObj.last_page || 1),
    total: Number(metaObj.total ?? count),
    per_page: Number(metaObj.per_page || perPage),
    from: Number(metaObj.from || (currentPage - 1) * perPage + 1),
    to: Number(metaObj.to || (currentPage - 1) * perPage + count),
  };
}

const isSchoolRole = (role: Role | string): boolean => {
  if (typeof role === "string") {
    const name = role.toLowerCase();
    return name.includes("kepala") || name.includes("hubin") || name.includes("kaprog") || name.includes("wali") || name.includes("pembimbing") || name.includes("sekolah") || name.includes("staf");
  }
  if (role.role_type?.toLowerCase() === "school") return true;
  const name = role.name.toLowerCase();
  return name.includes("kepala") || name.includes("hubin") || name.includes("kaprog") || name.includes("wali") || name.includes("pembimbing") || name.includes("sekolah") || name.includes("staf");
};

export default function SchoolUsersPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedUserDetail, setSelectedUserDetail] = useState<User | null>(null);

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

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

  const canRead = hasPermission("school-users:read");
  const canCreate = hasPermission("school-users:create");
  const canUpdate = hasPermission("school-users:update");
  const canDelete = hasPermission("school-users:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Manajemen Sekolah");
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
  //  FETCH ROLES (Filtered for School Roles)
  // ==========================================
  const [rolesData, setRolesData] = useState<Role[]>([]);
  const [usersResult, setUsersResult] = useState<{
    data: User[];
    pagination: PaginatedMeta;
  }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE }
  });
  const [isUsersLoading, setIsUsersLoading] = useState(true);

  // 1. Fetch Assignable Roles from backend & filter for role_type === "school"
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchRoles = async () => {
      try {
        const res = await userService.getRoles();
        if (isMounted) {
          const allRoles = extractArrayData<Role>(res.data);
          const schoolOnlyRoles = allRoles.filter(r => isSchoolRole(r));
          setRolesData(schoolOnlyRoles);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchRoles();
    return () => { isMounted = false; };
  }, [authLoading]);

  const schoolRoles = rolesData;

  const fetchUsers = async (signal?: AbortSignal) => {
    if (authLoading) return;
    try {
      setIsUsersLoading(true);
      const params: Record<string, unknown> = { page: currentPage, per_page: perPage };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      if (filterRoleId) {
        params.role_id = filterRoleId;
      }
      const res = await userService.getUsers(params);
      const fetchedData = extractArrayData<User>(res.data);

      // Filter only users that have at least one school role
      const filteredSchoolUsers = fetchedData.filter(u => {
        const userRoles = u.roles || [];
        if (userRoles.length === 0) return true; // Include if untyped staff
        return userRoles.some(r => isSchoolRole(r));
      });

      const meta = extractPaginatedMeta(res.data, currentPage, perPage, filteredSchoolUsers.length);
      setUsersResult({ data: filteredSchoolUsers, pagination: meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchUsers(controller.signal);
    return () => {
      controller.abort();
    };
  }, [currentPage, perPage, debouncedSearch, filterRoleId, authLoading]);

  const usersList = usersResult.data;
  const pagination = usersResult.pagination;

  const handleEditUser = (targetUser: User) => {
    router.push(`/dashboard/school-users/${targetUser.id}/edit`);
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeleteUser = (targetUser: User) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Akun Staf Sekolah",
      message: `Apakah Anda yakin ingin menghapus akun staf '${targetUser.full_name}'? Tindakan ini akan menonaktifkan akses staf secara permanen.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await userService.deleteUser(targetUser.id);
          toast.success("Akun staf sekolah berhasil dinonaktifkan.");
          fetchUsers();
        } catch (err: unknown) {
          console.error("Failed to delete school user:", err);
          const axiosErr = err as { response?: { data?: { message?: string } } };
          const errorMsg = axiosErr.response?.data?.message || "Gagal menghapus pengguna staf dari sistem.";
          toast.error(errorMsg);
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
          <StatCard
            title="Total Staf Sekolah"
            value={pagination.total}
            icon={Users}
          />
          <StatCard
            title="Peran Tipe Sekolah"
            value={schoolRoles.length}
            icon={ShieldCheck}
          />
        </div>

        {/* Panel Pencarian & Filter */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-border p-4 rounded-[8px] shadow-sm">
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
                  ...schoolRoles.map((r: Role) => ({ value: String(r.id), label: r.name }))
                ]}
              />
            </div>
          </div>
        </div>

        {/* Card Table */}
        <div className="overflow-hidden border border-border rounded-[8px] bg-white shadow-sm relative">
          <SchoolUsersTableComponent
            users={usersList}
            isLoading={isUsersLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={pagination.current_page}
            perPage={pagination.per_page}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
            onDetail={setSelectedUserDetail}
            formatJoinedDate={formatJoinedDate}
          />

          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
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
