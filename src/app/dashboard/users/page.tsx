"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
import { 
  Users, 
  Search, 
  UserPlus, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Info, 
  UserIcon
} from "lucide-react";

export default function UsersPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");
  const [perPage, setPerPage] = useState(10);
  
  // Debouncing search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1); // reset to page 1 on search change
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    showCancel: false,
    onConfirm: () => {}
  });

  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("school-users:read");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Manajemen Pengguna");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  TANSTACK QUERY INTEGRATION
  // ==========================================

  // 1. Fetch Peran (Roles)
  const { data: roles = [] } = useQuery({
    queryKey: ["roles"],
    queryFn: async () => {
      const res = await api.get("/v1/system/roles");
      return res.data || [];
    },
    enabled: !authLoading
  });

  // 2. Fetch Pengguna (Users List)
  const { 
    data: usersResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isUsersLoading 
  } = useQuery({
    queryKey: ["users", debouncedSearch, filterRoleId, perPage, currentPage],
    queryFn: async () => {
      const params: any = {
        page: currentPage,
        per_page: perPage
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filterRoleId) params.role_id = filterRoleId;

      const res = await api.get("/v1/system/users", { params });
      return {
        data: res.data.data || [],
        pagination: {
          current_page: res.data.current_page || 1,
          last_page: res.data.last_page || 1,
          total: res.data.total || 0,
          per_page: res.data.per_page || 10
        }
      };
    },
    enabled: !authLoading
  });

  const handleEditUser = (targetUser: any) => {
    router.push(`/dashboard/users/${targetUser.id}/edit`);
  };

  const handleDeleteUser = (targetUser: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Akun Pengguna",
      message: `Apakah Anda yakin ingin menghapus akun '${targetUser.full_name}'? Tindakan ini akan menonaktifkan akses pengguna secara permanen.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/v1/system/users/${targetUser.id}`);
          showToast("Pengguna Dihapus", "Akun pengguna berhasil dinonaktifkan.", "success");
          queryClient.invalidateQueries({ queryKey: ["users"] });
        } catch (err: any) {
          console.error("Failed to delete user:", err);
          const errorMsg = err.response?.data?.message || "Gagal menghapus pengguna dari sistem.";
          showToast("Gagal Menonaktifkan", errorMsg, "error");
        } finally {
          closeAlert();
        }
      }
    });
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  const usersList = usersResult.data;
  const pagination = usersResult.pagination;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />

      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
          <Users size={22} className="text-zinc-500" />
          Manajemen Pengguna
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Kelola kredensial akun pengguna sistem, sinkronisasi profil, serta alokasi wewenang operasional.
        </p>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 flex-1">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari nama, email, username..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
          </div>

          <div>
            <select
              value={filterRoleId}
              onChange={(e) => {
                setFilterRoleId(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">Semua Peran / Role</option>
              {roles.map((r: any) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(parseInt(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value={10}>10 per halaman</option>
              <option value={25}>25 per halaman</option>
              <option value={50}>50 per halaman</option>
            </select>
          </div>
        </div>

        <Button
          variant="solid"
          size="sm"
          onClick={() => router.push("/dashboard/users/create")}
          className="flex items-center gap-1.5 shrink-0 self-start md:self-auto"
        >
          <UserPlus size={14} />
          New User
        </Button>
      </div>

      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        {isUsersLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isUsersLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">No</TableHead>
                <TableHead>Nama Pengguna</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-start w-40">Role</TableHead>
                <TableHead>Tgl Terdaftar</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersList.length === 0 && !isUsersLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada pengguna ditemukan. Sesuaikan kriteria pencarian Anda.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                usersList.map((u: any, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  
                  const formatJoinedDate = (dateStr?: string) => {
                    if (!dateStr) return "-";
                    const date = new Date(dateStr);
                    return date.toLocaleString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit"
                    });
                  };

                  return (
                    <TableRow key={u.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      <TableCell className="font-semibold text-zinc-950">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-zinc-300 text-zinc-800 flex items-center justify-center font-bold text-sm shadow-sm shrink-0 overflow-hidden">
                            {u.avatar ? (
                              <img 
                                src={u.avatar} 
                                alt="Foto Profil" 
                                className="h-full w-full object-cover transition duration-200 group-hover:scale-105" 
                              />
                            ) : (
                              <UserIcon size={24} strokeWidth={1.5} className="text-zinc-400 transition duration-200 group-hover:scale-105" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-zinc-950 block truncate max-w-[200px]" title={u.full_name}>
                              {u.full_name}
                            </span>
                            <span className="text-sm text-zinc-400 block font-mono">
                              @{u.username}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-zinc-950 mr-2">
                        {u.email}
                      </TableCell>
                      <TableCell className="text-start w-40">
                        <div className="flex flex-wrap gap-1">
                          {u.roles && u.roles.length > 0 ? (
                            u.roles.map((rName: string) => {
                              const getRoleBadgeClasses = (name: string) => {
                                const n = name.toLowerCase();
                                if (n.includes("super admin")) return "bg-red-50 text-red-700 border-red-200";
                                if (n.includes("perusahaan") || n.includes("lapangan") || n.includes("industri")) {
                                  return "bg-emerald-50 text-emerald-700 border-emerald-200";
                                }
                                if (n.includes("siswa")) return "bg-violet-50 text-violet-700 border-violet-200";
                                if (n.includes("orang tua") || n.includes("wali")) return "bg-amber-50 text-amber-700 border-amber-200";
                                if (["kepala sekolah", "hubin", "kaprog", "wali kelas", "pembimbing"].some(s => n.includes(s))) {
                                  return "bg-blue-50 text-blue-700 border-blue-200";
                                }
                                return "bg-zinc-50 text-zinc-700 border-zinc-200";
                              };
                              return (
                                <span key={rName} className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-sm font-bold tracking-tight ${getRoleBadgeClasses(rName)}`}>
                                  {rName}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-sm text-zinc-400 italic font-medium">No role</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-zinc-500">
                        {formatJoinedDate(u.created_at)}
                      </TableCell>
                      <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={() => handleEditUser(u)}
                            className="p-1 rounded text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 transition cursor-pointer"
                            title="Edit user"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1 rounded text-zinc-400 hover:bg-red-100 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
                            title="Hapus user"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <TablePagination
          current_page={pagination.current_page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={usersList.length}
          onPageChange={(page) => setCurrentPage(page)}
          isLoading={isUsersLoading}
        />
      </div>

    </div>
  );
}
