"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin } from "@/types";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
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
  RefreshCw, 
  Search, 
  UserPlus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Info
} from "lucide-react";

export default function UsersManagementPage() {
  const { user, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const [roles, setRoles] = useState<RoleAdmin[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");
  const [perPage, setPerPage] = useState(10);
  
  const [isLoading, setIsLoading] = useState(true);

  // Refactored Toast State to support multiple types (success, error)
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

  // Batasi akses: Hanya role terpilih yang boleh masuk
  useEffect(() => {
    if (!authLoading) {
      const allowed = 
        hasRole("Super Admin") || 
        hasRole("Kepala Sekolah") || 
        hasRole("Hubin") || 
        hasRole("Kaprog/Kaprodi") || 
        hasRole("Admin Perusahaan");
        
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasRole, router]);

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

  // Muat data pilihan peran dan daftar pengguna
  useEffect(() => {
    async function loadRoles() {
      try {
        const rolesRes = await api.get("/admin/roles");
        setRoles(rolesRes.data);
      } catch (err) {
        console.error("Failed to load roles list:", err);
      }
    }
    if (!authLoading) {
      loadRoles();
    }
  }, [authLoading]);

  useEffect(() => {
    if (!authLoading) {
      fetchUsers(pagination.current_page);
    }
  }, [searchTerm, filterRoleId, perPage, authLoading]);

  // Ambil daftar pengguna terdaftar dari backend
  const fetchUsers = async (page = 1) => {
    try {
      setIsLoading(true);
      const params: any = {
        page,
        per_page: perPage
      };
      if (searchTerm) params.search = searchTerm;
      if (filterRoleId) params.role_id = filterRoleId;

      const res = await api.get("/admin/users", { params });
      setUsersList(res.data.data);
      setPagination({
        current_page: res.data.current_page,
        last_page: res.data.last_page,
        total: res.data.total,
        per_page: res.data.per_page
      });
    } catch (err) {
      console.error("Failed to fetch users list:", err);
    } finally {
      setIsLoading(false);
    }
  };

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
          await api.delete(`/admin/users/${targetUser.id}`);
          showToast("Pengguna Dihapus", "Akun pengguna berhasil dinonaktifkan.", "success");
          fetchUsers(pagination.current_page);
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

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({
      open: true,
      title,
      msg,
      type
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={1500}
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
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight">Kelola Pengguna</h1>
        <p className="text-sm md:text-base text-zinc-500">
          Kelola profil pengguna, status keanggotaan, dan petakan peran mereka untuk mengakses menu sistem.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        
        <div className="flex gap-2 flex-1 flex-col md:flex-row md:items-center">
          <div className="relative flex-1 w-full md:w-1/2">
            <input type="text"
              placeholder="Cari nama, email, username..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
          </div>

          <div className="flex gap-2 w-full md:w-1/2">
            <select
              value={filterRoleId}
              onChange={(e) => setFilterRoleId(e.target.value)}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-xs md:text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
            >
              <option value="">Semua Peran</option>
              {roles.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>

            <select
              value={perPage}
              onChange={(e) => setPerPage(parseInt(e.target.value))}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-xs md:text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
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
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-center w-20">Verified</TableHead>
                <TableHead className="text-start w-32">Roles</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersList.length === 0 && !isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada pengguna ditemukan. Sesuaikan kriteria pencarian Anda.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                usersList.map((u, index) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      <TableCell className="font-semibold text-zinc-950">
                        {u.full_name}
                      </TableCell>
                      <TableCell className="font-mono text-zinc-950">
                        {u.email}
                      </TableCell>
                      <TableCell className="text-center w-20">
                        <div className="flex justify-center">
                          {u.is_active ? (
                            <CheckCircle size={16} className="text-emerald-600" />
                          ) : (
                            <XCircle size={16} className="text-red-500" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-start w-32">
                        {u.role ? (
                          <span className="inline-flex items-center gap-1 rounded bg-zinc-50 border border-zinc-200 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                            {u.role.name}
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-400 italic">No role</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-zinc-400">
                        {u.created_at ? new Date(u.created_at).toISOString().replace('T', ' ').substring(0, 19) : '-'}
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
                            className="p-1 rounded text-zinc-400 hover:bg-red-55 bg-red-50 text-red-600 hover:border-red-600 border border-transparent transition cursor-pointer"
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
          onPageChange={(page) => fetchUsers(page)}
          isLoading={isLoading}
        />
      </div>

    </div>
  );
}
