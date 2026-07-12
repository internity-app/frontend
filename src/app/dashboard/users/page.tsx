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
import Table, { TableColumn } from "@/components/ui/Table";
import { 
  RefreshCw, 
  Search, 
  UserPlus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle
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
  const [successToast, setSuccessToast] = useState({ open: false, title: "", msg: "" });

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
    } catch (err: any) {
      console.error("Failed to fetch users list:", err);
      showErrorAlert("Gagal memuat daftar pengguna. Pastikan Anda memiliki akses yang memadai.");
    } finally {
      setIsLoading(false);
    }
  };

  // Navigasi ke halaman edit profil pengguna
  const handleEditUser = (u: any) => {
    router.push(`/dashboard/users/${u.id}/edit`);
  };

  // Aksi konfirmasi hapus pengguna
  const handleDeleteUser = (u: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Pengguna",
      message: `Apakah Anda yakin ingin menghapus pengguna '${u.full_name}'? Tindakan ini tidak dapat dibatalkan.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/admin/users/${u.id}`);
          showSuccessToast("Pengguna Dihapus", "Akun pengguna berhasil dihapus dari sistem.");
          fetchUsers(1);
        } catch (err: any) {
          console.error("Failed to delete user:", err);
          showErrorAlert("Gagal menghapus pengguna.");
        } finally {
          closeAlert();
        }
      }
    });
  };

  const showErrorAlert = (message: string) => {
    setAlertConfig({
      isOpen: true,
      title: "Operasi Gagal",
      message,
      type: "error",
      showCancel: false,
      onConfirm: closeAlert
    });
  };

  const showSuccessToast = (title: string, msg: string) => {
    setSuccessToast({ open: true, title, msg });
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

  const columns: TableColumn[] = [
    {
      header: "No",
      key: "no",
      className: "text-center w-12 text-zinc-950",
      render: (_, index) => {
        const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
        return <span className="font-mono font-medium text-zinc-400">{rowNumber}</span>;
      }
    },
    {
      header: "Name",
      key: "full_name",
      className: "font-semibold text-zinc-950"
    },
    {
      header: "Email",
      key: "email",
      className: "font-mono text-[11px] text-zinc-950",
      render: (u) => u.email
    },
    {
      header: "Verified",
      key: "is_active",
      className: "text-center w-20 text-zinc-950",
      render: (u) => (
        <div className="flex justify-center">
          {u.is_active ? (
            <CheckCircle size={16} className="text-emerald-600" />
          ) : (
            <XCircle size={16} className="text-red-500" />
          )}
        </div>
      )
    },
    {
      header: "Roles",
      key: "role",
      className: "text-start w-32 text-zinc-950",
      render: (u) => u.role ? (
        <span className="inline-flex items-center gap-1 rounded bg-zinc-50 border border-zinc-200 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-700">
          {u.role.name}
        </span>
      ) : (
        <span className="text-[10px] text-zinc-400 italic">No role</span>
      )
    },
    {
      header: "Joined",
      key: "created_at",
      className: "font-mono text-[11px] text-zinc-950",
      render: (u) => u.created_at ? new Date(u.created_at).toISOString().replace('T', ' ').substring(0, 19) : '-'
    },
    {
      header: "Actions",
      key: "actions",
      className: "text-right w-24 text-zinc-950",
      render: (u) => (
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
            className="p-1 rounded text-zinc-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
            title="Hapus user"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      
      <Toast
        isOpen={successToast.open}
        title={successToast.title}
        message={successToast.msg}
        type="success"
        onClose={() => setSuccessToast(prev => ({ ...prev, open: false }))}
        duration={3000}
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
        <h1 className="text-xl font-bold text-zinc-950 tracking-tight">Kelola Pengguna</h1>
        <p className="text-xs text-zinc-500">
          Kelola profil pengguna, status keanggotaan, dan petakan peran mereka untuk mengakses menu sistem.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1 max-w-2xl">
          
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              placeholder="Cari nama, email, username..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-2 text-xs text-zinc-900 outline-none focus:border-zinc-500 transition"
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
          </div>

          <select
            value={filterRoleId}
            onChange={(e) => setFilterRoleId(e.target.value)}
            className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
          >
            <option value="">Semua Peran</option>
            {roles.map(r => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>

          <select
            value={perPage}
            onChange={(e) => setPerPage(parseInt(e.target.value))}
            className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer"
          >
            <option value={10}>10 per halaman</option>
            <option value={25}>25 per halaman</option>
            <option value={50}>50 per halaman</option>
          </select>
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

      <Table
        columns={columns}
        data={usersList}
        isLoading={isLoading}
        emptyStateMessage="Tidak ada pengguna ditemukan. Sesuaikan kriteria pencarian Anda."
        pagination={pagination}
        onPageChange={(page) => fetchUsers(page)}
      />

    </div>
  );
}
