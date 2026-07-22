"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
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
  UserPlus, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Info,
  ShieldAlert,
  UserCheck,
  Eye,
  X
} from "lucide-react";

export default function UsersPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");
  const [perPage, setPerPage] = useState(10);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedUserDetail, setSelectedUserDetail] = useState<any>(null);

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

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

  // Guard access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasRole, router]);

  // Sync title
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
  //  MANUAL FETCHING STATE
  // ==========================================
  const [rolesData, setRolesData] = useState<any[]>([]);
  const [usersResult, setUsersResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isUsersLoading, setIsUsersLoading] = useState(true);

  // 1. Fetch Roles on mount
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchRoles = async () => {
      try {
        const res = await api.get("/v1/system/roles");
        if (isMounted) {
          setRolesData(res.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchRoles();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Hierarchy role filtering logic
  const roles = React.useMemo(() => {
    if (hasRole("Super Admin")) return rolesData;
    let allowedRolesList: string[] = [];
    if (hasRole("Kepala Sekolah")) {
      allowedRolesList = ["hubin", "kaprog/kaprodi", "wali kelas", "pembimbing sekolah", "siswa", "admin perusahaan", "pembimbing lapangan / industri"];
    } else if (hasRole("Hubin") || hasRole("Kaprog/Kaprodi")) {
      allowedRolesList = ["wali kelas", "pembimbing sekolah", "siswa", "admin perusahaan", "pembimbing lapangan / industri"];
    }
    return rolesData.filter((r: any) => allowedRolesList.includes(r.name.toLowerCase()));
  }, [rolesData, hasRole]);

  // 2. Fetch Users on parameters change
  const fetchUsers = async () => {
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
      const res = await api.get("/v1/system/users", { params });
      setUsersResult({
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [currentPage, perPage, debouncedSearch, filterRoleId, authLoading]);

  const usersList = usersResult.data;
  const pagination = usersResult.pagination;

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
          fetchUsers();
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

  const formatJoinedDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const getInitials = (name: string) => {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  // Calculate current month's new users in the list
  const currentMonthNewUsers = usersList.filter((u: any) => {
    if (!u.created_at) return false;
    const date = new Date(u.created_at);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;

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

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Users size={24} className="text-zinc-500 shrink-0" />
            Manajemen Pengguna
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola kredensial akun pengguna sistem, sinkronisasi profil, serta alokasi wewenang operasional.
          </p>
        </div>
        <Button
          variant="solid"
          size="md"
          onClick={() => router.push("/dashboard/users/create")}
          className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
        >
          <UserPlus size={14} />
          New User
        </Button>
      </div>

      {/* Grid Statistik Ringkas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Pengguna"
          value={pagination.total}
          icon={Users}
        />
        <StatCard
          title="Peran Terdefinisi"
          value={roles.length}
          icon={ShieldAlert}
        />
        <StatCard
          title="Akun Baru (Bulan Ini)"
          value={currentMonthNewUsers}
          icon={UserCheck}
        />
      </div>

      {/* Panel Pencarian & Filter */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 flex-1">
          <SearchInput
            placeholder="Cari nama, email, username..."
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
                { value: "", label: "Semua Peran / Role" },
                ...roles.map((r: any) => ({ value: r.id.toString(), label: r.name }))
              ]}
            />
          </div>

          <div>
            <Select
              value={perPage.toString()}
              onChange={(e) => {
                setPerPage(parseInt(e.target.value));
                setCurrentPage(1);
              }}
              options={[
                { value: "10", label: "10 per halaman" },
                { value: "25", label: "25 per halaman" },
                { value: "50", label: "50 per halaman" }
              ]}
            />
          </div>
        </div>
      </div>

      {/* Tabel Pengguna */}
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
                <TableHead className="text-start w-40">Role / Peran</TableHead>
                <TableHead className="text-center w-24">Status</TableHead>
                <TableHead>Tgl Terdaftar</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersList.length === 0 && !isUsersLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada pengguna ditemukan. Sesuaikan kriteria pencarian Anda.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                usersList.map((u: any, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      
                      <TableCell className="font-semibold text-zinc-950">
                        <div className="flex items-center gap-3">
                          {u.avatar ? (
                            <div className="h-9 w-9 rounded-full border border-zinc-200 overflow-hidden shadow-sm shrink-0">
                              <img 
                                src={u.avatar} 
                                alt={u.full_name} 
                                className="h-full w-full object-cover" 
                              />
                            </div>
                          ) : (
                            <div className="h-9 w-9 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs shadow-sm shrink-0 select-none">
                              {getInitials(u.full_name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="font-bold text-zinc-950 block truncate max-w-44" title={u.full_name}>
                              {u.full_name}
                            </span>
                            <span className="text-xs text-zinc-400 block font-mono">
                              @{u.username}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="font-mono text-zinc-900 text-sm">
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
                                <span key={rName} className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-bold tracking-tight leading-none ${getRoleBadgeClasses(rName)}`}>
                                  {rName}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-xs text-zinc-400 italic font-medium">No role</span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-center w-24">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                          u.is_active 
                            ? "bg-emerald-100/60 text-emerald-800 border-emerald-200" 
                            : "bg-zinc-100 text-zinc-500 border-zinc-200"
                        }`}>
                          {u.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </TableCell>

                      <TableCell className="font-mono text-zinc-500 text-sm">
                        {formatJoinedDate(u.created_at)}
                      </TableCell>

                       <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={() => setSelectedUserDetail(u)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Detail User"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            onClick={() => handleEditUser(u)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Edit User"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:text-red-700 transition cursor-pointer"
                            title="Hapus User"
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

      {/* User Detail Modal */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50">
              <h2 className="text-base font-bold text-zinc-950">Detail Pengguna Sistem</h2>
              <button 
                onClick={() => setSelectedUserDetail(null)}
                className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="flex items-center gap-4 border-b border-zinc-100 pb-4">
                {selectedUserDetail.avatar ? (
                  <img src={selectedUserDetail.avatar} className="h-16 w-16 rounded-full border border-zinc-200 object-cover" />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-lg select-none">
                    {getInitials(selectedUserDetail.full_name)}
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-zinc-950">{selectedUserDetail.full_name}</h3>
                  <span className="text-sm text-zinc-500 font-mono">@{selectedUserDetail.username}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Email</span>
                  <span className="font-semibold text-zinc-800 font-mono truncate block" title={selectedUserDetail.email}>{selectedUserDetail.email}</span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nomor Telepon</span>
                  <span className="font-semibold text-zinc-800">{selectedUserDetail.phone_number || "-"}</span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Akun</span>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 mt-0.5 text-xs font-bold border ${
                    selectedUserDetail.is_active 
                      ? "bg-emerald-100/60 text-emerald-800 border-emerald-200" 
                      : "bg-zinc-100 text-zinc-500 border-zinc-200"
                  }`}>
                    {selectedUserDetail.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Terdaftar</span>
                  <span className="font-semibold text-zinc-800">{formatJoinedDate(selectedUserDetail.created_at)}</span>
                </div>
                <div className="col-span-2">
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Daftar Peran (Roles)</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedUserDetail.roles?.map((rName: string) => (
                      <span key={rName} className="inline-flex items-center rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-bold text-zinc-700">
                        {rName}
                      </span>
                    )) || "-"}
                  </div>
                </div>

                {selectedUserDetail.profile && (
                  <div className="col-span-2 border-t border-zinc-100 pt-3.5 mt-1 space-y-3">
                    <span className="block text-xs font-bold text-zinc-500 uppercase tracking-wider">Informasi Profil Sekolah ({selectedUserDetail.profile.type})</span>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      {selectedUserDetail.profile.nis && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">NIS (Nomor Induk Siswa)</span>
                          <span className="font-semibold text-zinc-800 font-mono">{selectedUserDetail.profile.nis}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.nip && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">NIP (Nomor Induk Pegawai)</span>
                          <span className="font-semibold text-zinc-800 font-mono">{selectedUserDetail.profile.nip}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.class_name && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">Kelas</span>
                          <span className="font-semibold text-zinc-800">{selectedUserDetail.profile.class_name}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.major_name && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">Jurusan</span>
                          <span className="font-semibold text-zinc-800">{selectedUserDetail.profile.major_name}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.company_name && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">Perusahaan Mitra</span>
                          <span className="font-semibold text-zinc-800">{selectedUserDetail.profile.company_name}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.position && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">Jabatan</span>
                          <span className="font-semibold text-zinc-800">{selectedUserDetail.profile.position}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.guardian_name && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">Nama Orang Tua/Wali</span>
                          <span className="font-semibold text-zinc-800">{selectedUserDetail.profile.guardian_name}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.relationship && (
                        <div>
                          <span className="block text-xs font-bold text-zinc-400">Hubungan Keluarga</span>
                          <span className="font-semibold text-zinc-800">{selectedUserDetail.profile.relationship}</span>
                        </div>
                      )}
                      {selectedUserDetail.profile.address && (
                        <div className="col-span-2">
                          <span className="block text-xs font-bold text-zinc-400">Alamat Rumah</span>
                          <span className="font-semibold text-zinc-800">{selectedUserDetail.profile.address}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center justify-end px-5 py-4 border-t border-zinc-100 bg-zinc-50">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedUserDetail(null)}
                className="cursor-pointer"
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
