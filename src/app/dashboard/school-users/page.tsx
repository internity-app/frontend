"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { useUsersQuery, useRolesListQuery } from "@/hooks/queries/useUserQueries";
import Button from "@/components/ui/Button";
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

export default function SchoolUsersPage() {
  const { user: currentUser, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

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
      const allowed = hasRole("Super Admin") || hasPermission("school-users:read");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Setup Pengguna Sekolah");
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
  const { data: roles = [] } = useRolesListQuery(!authLoading);
  const { 
    data: usersResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isUsersLoading 
  } = useUsersQuery(currentPage, perPage, debouncedSearch, filterRoleId, !authLoading);

  const usersList = usersResult.data;
  const pagination = usersResult.pagination;

  const schoolRolesList = ["kepala sekolah", "hubin", "kaprog/kaprodi", "wali kelas", "pembimbing sekolah"];

  // Filter roles dropdown to only show school roles
  const filteredSchoolRoles = roles.filter((r: any) => 
    schoolRolesList.includes(r.name.toLowerCase())
  );

  // Filter users list to only show school users
  const filteredSchoolUsers = usersList.filter((u: any) => 
    u.roles?.some((rName: string) => schoolRolesList.includes(rName.toLowerCase()))
  );

  const handleEditUser = (targetUser: any) => {
    const isTargetHigher = targetUser.roles?.some((r: string) => r === "Super Admin" || r === "Kepala Sekolah");
    if (!hasRole("Super Admin") && isTargetHigher) {
      showToast("Akses Ditolak", "Anda tidak memiliki wewenang untuk menyunting pengguna dengan tingkat wewenang di atas Anda.", "error");
      return;
    }
    router.push(`/dashboard/school-users/${targetUser.id}/edit`);
  };

  const handleDeleteUser = (targetUser: any) => {
    const isTargetHigher = targetUser.roles?.some((r: string) => r === "Super Admin" || r === "Kepala Sekolah");
    if (!hasRole("Super Admin") && isTargetHigher) {
      showToast("Akses Ditolak", "Anda tidak memiliki wewenang untuk menonaktifkan pengguna dengan tingkat wewenang di atas Anda.", "error");
      return;
    }
    
    setAlertConfig({
      isOpen: true,
      title: "Nonaktifkan Pengguna",
      message: `Apakah Anda yakin ingin menonaktifkan akun untuk '${targetUser.full_name}'? Pengguna tidak akan bisa masuk ke sistem.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/v1/system/users/${targetUser.id}`);
          showToast("Berhasil", "Pengguna berhasil dinonaktifkan.", "success");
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

  // Count school-specific users on current page
  const activeCount = filteredSchoolUsers.filter((u: any) => u.is_active).length;
  const totalCountToDisplay = filterRoleId ? pagination.total : filteredSchoolUsers.length;
  const lastPageToDisplay = filterRoleId ? pagination.last_page : 1;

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
            Setup Pengguna Sekolah
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola akun Guru Pembimbing, Wali Kelas, Orang Tua, dan Siswa beserta data NIS/NIP pendukung.
          </p>
        </div>
        {(hasRole("Super Admin") || hasPermission("school-users:create")) && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push("/dashboard/school-users/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <UserPlus size={14} />
            Tambah Pengguna
          </Button>
        )}
      </div>

      {/* Grid Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Pengguna"
          value={totalCountToDisplay}
          icon={Users}
        />
        <StatCard
          title="Pengguna Aktif"
          value={activeCount}
          icon={UserCheck}
        />
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 flex-1">
          <SearchInput
            placeholder="Cari nama pengguna..."
            value={searchTerm}
            onChange={setSearchTerm}
          />

          <div>
            <select
              value={filterRoleId}
              onChange={(e) => {
                setFilterRoleId(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer font-medium"
            >
              <option value="">Semua Peran / Role</option>
              {filteredSchoolRoles.map((r: any) => (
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
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer font-medium"
            >
              <option value={10}>10 per halaman</option>
              <option value={25}>25 per halaman</option>
              <option value={50}>50 per halaman</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Data */}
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
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSchoolUsers.length === 0 && !isUsersLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada pengguna sekolah ditemukan.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredSchoolUsers.map((u: any, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  
                  // Check delete permission constraints (Hubin cannot edit/delete Super Admin & Kepala Sekolah)
                  const isTargetHigher = u.roles?.some((r: string) => r === "Super Admin" || r === "Kepala Sekolah");
                  const canModify = hasRole("Super Admin") || !isTargetHigher;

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

                      <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={() => setSelectedUserDetail(u)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Detail User"
                          >
                            <Eye size={13} />
                          </button>
                          {canModify && (hasRole("Super Admin") || hasPermission("school-users:update")) && (
                            <button
                              onClick={() => handleEditUser(u)}
                              className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                              title="Edit User"
                            >
                              <Edit2 size={13} />
                            </button>
                          )}
                          {canModify && (hasRole("Super Admin") || hasPermission("school-users:delete")) && (
                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:text-red-700 transition cursor-pointer"
                              title="Hapus User"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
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
          last_page={lastPageToDisplay}
          total={totalCountToDisplay}
          per_page={pagination.per_page}
          dataCount={filteredSchoolUsers.length}
          onPageChange={(page) => setCurrentPage(page)}
          isLoading={isUsersLoading}
        />
      </div>

      {/* User Detail Modal */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-150 bg-zinc-50">
              <h2 className="text-base font-bold text-zinc-950">Detail Pengguna Sekolah</h2>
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
