"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import { ArrowLeft, ShieldAlert } from "lucide-react";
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
  PlusCircle, 
  Edit2, 
  Trash2, 
  Eye, 
  X,
  Phone,
  Mail,
  User,
  ShieldCheck,
  Briefcase
} from "lucide-react";

export default function CompanyStaffsPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSuperAdmin = hasRole("Super Admin");

  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedStaffDetail, setSelectedStaffDetail] = useState<any>(null);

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

  const canRead = hasRole("Super Admin") || hasPermission("company-staffs:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-staffs:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-staffs:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-staffs:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Staf & Pembimbing Lapangan");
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
  const [staffResult, setStaffResult] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isStaffLoading, setIsStaffLoading] = useState(true);

  const fetchStaffs = async () => {
    if (authLoading) return;
    try {
      setIsStaffLoading(true);
      const params: Record<string, unknown> = { page: currentPage };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (companyId) params.company_id = companyId;

      const res = await api.get("/v1/company/supervisors", { params });
      setStaffResult({
        data: res.data?.data?.data || res.data?.data || [],
        pagination: res.data?.data || res.data || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsStaffLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffs();
  }, [currentPage, debouncedSearch, companyId, authLoading]);

  const staffList = staffResult.data || [];
  const pagination = staffResult.pagination;

  const pembimbingList = React.useMemo(() => {
    return staffList.filter((s: any) => s.role?.name !== "Admin Perusahaan");
  }, [staffList]);

  const adminList = React.useMemo(() => {
    return staffList.filter((s: any) => s.role?.name === "Admin Perusahaan");
  }, [staffList]);

  const handleEditStaff = (staff: any) => {
    router.push(isSchoolManagement ? `/dashboard/company/staffs/${staff.id}/edit?company_id=${companyId}` : `/dashboard/company/staffs/${staff.id}/edit`);
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeleteStaff = (targetStaff: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Staf / Pembimbing",
      message: `Apakah Anda yakin ingin menghapus '${targetStaff.full_name}' dari pembimbing lapangan perusahaan? Pengguna ini tidak akan memiliki akses bimbingan lagi.`,
      type: "warning",
      showCancel: true,
      confirmText: "Hapus Staf",
      cancelText: "Batal",
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        closeAlert();
        try {
          await api.delete(`/v1/company/supervisors/${targetStaff.id}`);
          showToast("Berhasil Dihapus", `'${targetStaff.full_name}' berhasil dihapus dari daftar staf pembimbing.`, "success");
          fetchStaffs();
        } catch (err: any) {
          console.error("Gagal menghapus supervisor:", err);
          showToast(
            "Gagal Menghapus", 
            err.response?.data?.message || "Tidak dapat menghapus staf ini karena masih mendampingi penempatan PKL aktif siswa.", 
            "error"
          );
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
  };

  if (authLoading || isStaffLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // 1. Guard for Company Users who are not linked to a company
  if (isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  // 2. Guard for School Management users who access without company_id
  if (isSchoolManagement && !companyId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
        <ShieldAlert size={24} className="text-red-600 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <h3 className="text-base font-bold text-red-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
          <p className="text-sm text-red-700 leading-relaxed">
            Halaman ini membutuhkan ID Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
          </p>
          <div className="pt-2">
            <button
              onClick={() => router.push("/dashboard/companies")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition cursor-pointer"
            >
              Kembali ke Kelola Perusahaan
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Back button for School Management */}
      {isSchoolManagement && (
        <div>
          <button
            onClick={() => router.push("/dashboard/companies")}
            className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 hover:text-zinc-950 transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            Kembali ke Kelola Perusahaan
          </button>
        </div>
      )}
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={3000}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
      />

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Users size={24} className="text-zinc-500 shrink-0" />
            Kelola Staf & Pembimbing Lapangan
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Daftarkan rekan pembimbing lapangan (industri) baru dan kelola hak akses atau jabatan operasional mereka.
          </p>
        </div>
        {(hasRole("Super Admin") || hasPermission("company-staffs:create")) && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push(isSchoolManagement ? `/dashboard/company/staffs/create?company_id=${companyId}` : "/dashboard/company/staffs/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <PlusCircle size={14} />
            Tambah Staf Baru
          </Button>
        )}
      </div>

      {/* SEARCH / FILTER CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full">
            <SearchInput
              placeholder="Cari nama staf atau email..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
        </div>
      </div>

      {/* ADMINISTRATOR COMPANY CARD (CONTACT PUSAT) */}
      {adminList.length > 0 && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-5 space-y-4">
          <div className="flex items-center gap-2 text-primary font-bold text-sm uppercase tracking-wider">
            <ShieldCheck size={18} />
            Administrator Perusahaan (Kontak Pusat / Admin Pusat)
          </div>
          <p className="text-sm text-zinc-600 leading-relaxed font-medium">
            Administrator Perusahaan memiliki otorisasi penuh untuk mengelola pengaturan profil perusahaan, cabang kantor/geofence, shift kerja, dan menugaskan pembimbing lapangan.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-1">
            {adminList.map((adm: any) => (
              <div key={adm.id} className="bg-white border border-zinc-200/60 rounded-lg p-3 flex flex-col gap-1 shadow-2xs">
                <span className="font-bold text-zinc-900 text-sm">{adm.full_name}</span>
                <span className="text-zinc-500 text-xs flex items-center gap-1">
                  <Mail size={12} className="text-zinc-400" />
                  {adm.email || "-"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DATA TABLE CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Staf</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Penugasan Cabang</TableHead>
                <TableHead>Jabatan / Posisi</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status Akses</TableHead>
                <TableHead className="w-28 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pembimbingList && pembimbingList.length > 0 ? (
                pembimbingList.map((staff: any) => (
                  <TableRow key={staff.id}>
                    <TableCell className="font-bold text-zinc-950">{staff.full_name}</TableCell>
                    <TableCell className="text-zinc-600">{staff.email || "-"}</TableCell>
                    <TableCell className="text-zinc-700">
                      {(() => {
                        const bList = staff.company_branches || staff.companyBranches || staff.branches || staff.user?.company_branches || staff.user?.companyBranches || [];
                        return bList && bList.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-60">
                            {bList.map((b: any) => (
                              <span key={b.id || b.name} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                                {b.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-400 font-medium italic">-</span>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="text-zinc-700">{staff.position || "-"}</TableCell>
                    <TableCell className="text-zinc-700">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-zinc-100 text-zinc-800 border border-zinc-200">
                        {staff.role?.name || "-"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-bold border ${
                        staff.is_active 
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                          : "bg-zinc-100 text-zinc-600 border-zinc-200"
                      }`}>
                        {staff.is_active ? "Aktif" : "Non-aktif"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setSelectedStaffDetail(staff)}
                          className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                          title="Detail Profil Staf"
                        >
                          <Eye size={14} />
                        </button>
                        {(hasRole("Super Admin") || hasPermission("company-staffs:update")) && (
                          <button
                            onClick={() => handleEditStaff(staff)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Edit Profil Staf"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                        {(hasRole("Super Admin") || hasPermission("company-staffs:delete")) && (
                          <button
                            onClick={() => handleDeleteStaff(staff)}
                            className="p-1.5 rounded-md bg-red-50 border border-transparent text-red-600 hover:bg-red-100 hover:border-red-200 transition cursor-pointer"
                            title="Hapus Staf"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-zinc-400">
                    Belum ada data staf pembimbing terdaftar.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Server-side Pagination integration */}
        {pagination && pagination.last_page > 1 && (
          <TablePagination
            current_page={currentPage}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={staffList.length}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* DETAIL MODAL POPUP */}
      {selectedStaffDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <div 
            onClick={() => setSelectedStaffDetail(null)}
            className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm transition-opacity"
          ></div>

          {/* Modal Container */}
          <div className="relative z-10 w-full max-w-lg rounded-lg border border-zinc-200 bg-white p-6 shadow-xl animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <Users className="text-primary" size={20} />
                <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                  Detail Profil Staf & Pembimbing
                </h3>
              </div>
              <button 
                onClick={() => setSelectedStaffDetail(null)}
                className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="mt-4 space-y-4 text-sm text-zinc-700">
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nama Lengkap</span>
                <span className="text-zinc-900 font-bold text-base block">{selectedStaffDetail.full_name}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Username</span>
                  <span className="text-zinc-800 block">{selectedStaffDetail.username || "-"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Jabatan / Posisi</span>
                  <span className="text-zinc-800 font-bold block">{selectedStaffDetail.position || "-"}</span>
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-3 grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Email Kantor</span>
                  <span className="text-zinc-800 block items-center gap-1.5">
                    <Mail size={14} className="text-zinc-400" />
                    {selectedStaffDetail.email || "-"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nomor Telepon</span>
                  <span className="text-zinc-800 block items-center gap-1.5">
                    <Phone size={14} className="text-zinc-400" />
                    {selectedStaffDetail.phone_number || "-"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Peran Sistem</span>
                  <span className="text-zinc-800 block items-center gap-1.5">
                    <ShieldCheck size={14} className="text-zinc-400" />
                    {selectedStaffDetail.role?.name || "Pembimbing Perusahaan"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Status Akun</span>
                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-bold bg-zinc-100 text-zinc-800 border border-zinc-200 mt-1">
                    {selectedStaffDetail.is_active ? "Aktif" : "Non-aktif"}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="mt-6 flex justify-end pt-4 border-t border-zinc-100">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedStaffDetail(null)}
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
