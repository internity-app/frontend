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
  Calendar, 
  PlusCircle, 
  Edit2, 
  Trash2, 
  Info, 
  Clock,
  Building,
  Check,
  Eye,
  X
} from "lucide-react";

export default function CompanyShiftsPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const isSuperAdmin = hasRole("Super Admin");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Branch filter state
  const [selectedBranchId, setSelectedBranchId] = useState<number | "">("");

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [perPage, setPerPage] = useState(15);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedShiftDetail, setSelectedShiftDetail] = useState<any>(null);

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

  const canRead = hasRole("Super Admin") || hasPermission("work-schedules:read");
  const canCreate = hasRole("Super Admin") || hasPermission("work-schedules:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("work-schedules:update");
  const canDelete = hasRole("Super Admin") || hasPermission("work-schedules:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Pengaturan Shift Kerja");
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
  const [branches, setBranches] = useState<any[]>([]);
  const [isBranchesLoading, setIsBranchesLoading] = useState(true);

  const [shiftsResult, setShiftsResult] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isShiftsLoading, setIsShiftsLoading] = useState(true);

  // 1. Fetch branches
  useEffect(() => {
    if (authLoading || !companyId) return;
    let isMounted = true;

    const fetchBranches = async () => {
      try {
        setIsBranchesLoading(true);
        const res = await api.get("/v1/company/branches", { params: { per_page: 10, company_id: companyId } });
        const list = res.data?.data || res.data || [];
        if (isMounted) {
          setBranches(list);
          if (list.length > 0 && selectedBranchId === "") {
            setSelectedBranchId(list[0].id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsBranchesLoading(false);
      }
    };

    fetchBranches();
    return () => { isMounted = false; };
  }, [companyId, authLoading]);

  // 2. Fetch shifts
  const fetchShifts = async () => {
    if (authLoading || !selectedBranchId) return;
    try {
      setIsShiftsLoading(true);
      const params: Record<string, unknown> = { page: currentPage, company_branch_id: Number(selectedBranchId) };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await api.get("/v1/company/work-schedules", { params });
      setShiftsResult({
        data: res.data.data || [],
        pagination: res.data || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsShiftsLoading(false);
    }
  };

  useEffect(() => {
    fetchShifts();
  }, [currentPage, debouncedSearch, selectedBranchId, authLoading]);

  const shiftsList = shiftsResult.data;
  const pagination = shiftsResult.pagination;

  const handleEditShift = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/shifts/${id}/edit?company_id=${companyId}` : `/dashboard/company/shifts/${id}/edit`);
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeleteShift = (targetShift: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Shift Kerja",
      message: `Apakah Anda yakin ingin menghapus pola shift kerja '${targetShift.name}'?`,
      type: "warning",
      showCancel: true,
      confirmText: "Hapus Shift",
      cancelText: "Batal",
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        closeAlert();
        try {
          await api.delete(`/v1/company/work-schedules/${targetShift.id}`);
          showToast("Berhasil Dihapus", `Pola shift kerja '${targetShift.name}' berhasil dihapus.`, "success");
          fetchShifts();
        } catch (err: any) {
          console.error("Gagal menghapus shift:", err);
          showToast(
            "Gagal Menghapus", 
            err.response?.data?.message || "Tidak dapat menghapus shift kerja ini karena sedang digunakan oleh siswa aktif.", 
            "error"
          );
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
  };

  const getBranchName = (branchId: number) => {
    const found = branches.find((b: any) => b.id === branchId);
    return found ? found.name : `Cabang ID: ${branchId}`;
  };

  const getActiveDaysLabel = (shift: any) => {
    const days = [];
    if (shift.is_monday) days.push("Sen");
    if (shift.is_tuesday) days.push("Sel");
    if (shift.is_wednesday) days.push("Rab");
    if (shift.is_thursday) days.push("Kam");
    if (shift.is_friday) days.push("Jum");
    if (shift.is_saturday) days.push("Sab");
    if (shift.is_sunday) days.push("Min");
    return days.length > 0 ? days.join(", ") : "Tidak ada hari kerja";
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return "-";
    // If it has seconds like "08:00:00", strip the seconds
    return timeStr.length > 5 ? timeStr.substring(0, 5) : timeStr;
  };

  if (authLoading || isShiftsLoading) {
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

      {/* Warning if no branches */}
      {branches.length === 0 && !isBranchesLoading && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800 text-sm font-semibold">
          Belum ada kantor cabang terdaftar untuk perusahaan ini. Anda harus mendaftarkan kantor cabang terlebih dahulu sebelum dapat mengkonfigurasi shift kerja.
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
            <Clock size={24} className="text-zinc-500 shrink-0" />
            Pengaturan Shift Kerja
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Atur jam kerja harian, toleransi batas keterlambatan, serta aturan hari kerja operasional untuk siswa magang.
          </p>
        </div>
        {canCreate && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts/create?company_id=${companyId}` : "/dashboard/company/shifts/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <PlusCircle size={14} />
            Tambah Shift Baru
          </Button>
        )}
      </div>

      {/* SEARCH / FILTER CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <SearchInput
              placeholder="Cari nama pola shift..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
          
          {/* Branch Filter dropdown */}
          {branches.length > 0 && (
            <div className="w-full sm:max-w-xs shrink-0">
              <select
                value={selectedBranchId}
                onChange={(e) => {
                  setSelectedBranchId(e.target.value === "" ? "" : Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
              >
                {branches.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* DATA TABLE CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Shift</TableHead>
                <TableHead>Kantor Cabang</TableHead>
                <TableHead>Batas Check-in</TableHead>
                <TableHead>Batas Check-out</TableHead>
                <TableHead>Toleransi Telat</TableHead>
                <TableHead>Hari Kerja</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-28 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shiftsList && shiftsList.length > 0 ? (
                shiftsList.map((shift: any) => (
                  <TableRow key={shift.id}>
                    <TableCell className="font-bold text-zinc-950">{shift.name}</TableCell>
                    <TableCell className="text-zinc-700">{getBranchName(shift.company_branch_id)}</TableCell>
                    <TableCell className="font-mono text-zinc-600 text-sm">
                      {formatTime(shift.check_in_start)} s/d {formatTime(shift.check_in_end)}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-600 text-sm">
                      {formatTime(shift.check_out_start)} s/d {formatTime(shift.check_out_end)}
                    </TableCell>
                    <TableCell className="font-mono text-amber-700 font-bold text-sm">
                      {formatTime(shift.late_after)}
                    </TableCell>
                    <TableCell className="text-zinc-600 text-sm">{getActiveDaysLabel(shift)}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-bold border ${
                        shift.is_active 
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                          : "bg-zinc-100 text-zinc-600 border-zinc-200"
                      }`}>
                        {shift.is_active ? "Aktif" : "Non-aktif"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setSelectedShiftDetail(shift)}
                          className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                          title="Detail Shift"
                        >
                          <Eye size={14} />
                        </button>
                        {canUpdate && (
                          <button
                            onClick={() => handleEditShift(shift.id)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Edit Shift Kerja"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteShift(shift)}
                            className="p-1.5 rounded-md bg-red-50 border border-transparent text-red-600 hover:bg-red-100 hover:border-red-200 transition cursor-pointer"
                            title="Hapus Shift Kerja"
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
                  <TableCell colSpan={8} className="text-center py-10 text-zinc-400">
                    Belum ada data shift kerja dikonfigurasi.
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
            dataCount={shiftsList.length}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* DETAIL MODAL POPUP */}
      {selectedShiftDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <div 
            onClick={() => setSelectedShiftDetail(null)}
            className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm transition-opacity"
          ></div>

          {/* Modal Container */}
          <div className="relative z-10 w-full max-w-lg rounded-lg border border-zinc-200 bg-white p-6 shadow-xl animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="text-primary" size={20} />
                <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                  Detail Pola Shift Kerja
                </h3>
              </div>
              <button 
                onClick={() => setSelectedShiftDetail(null)}
                className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="mt-4 space-y-4 text-sm text-zinc-700">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nama Shift</span>
                  <span className="text-zinc-900 font-bold text-base block">{selectedShiftDetail.name}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Kantor Cabang</span>
                  <span className="text-zinc-800 block">{getBranchName(selectedShiftDetail.company_branch_id)}</span>
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-3 grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Batas Check-in</span>
                  <span className="text-zinc-800 font-mono block">
                    {formatTime(selectedShiftDetail.check_in_start)} s/d {formatTime(selectedShiftDetail.check_in_end)}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Batas Check-out</span>
                  <span className="text-zinc-800 font-mono block">
                    {formatTime(selectedShiftDetail.check_out_start)} s/d {formatTime(selectedShiftDetail.check_out_end)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Mulai Dianggap Terlambat</span>
                  <span className="text-amber-700 font-bold font-mono block">{formatTime(selectedShiftDetail.late_after)}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Status Keaktifan</span>
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold bg-zinc-100 text-zinc-800 border border-zinc-200 mt-1">
                    {selectedShiftDetail.is_active ? "Aktif" : "Non-aktif"}
                  </span>
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-3 space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Hari Kerja Aktif</span>
                <div className="grid grid-cols-7 gap-1 mt-1 text-center font-bold">
                  {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day, idx) => {
                    const keys = ["is_monday", "is_tuesday", "is_wednesday", "is_thursday", "is_friday", "is_saturday", "is_sunday"];
                    const isActive = !!selectedShiftDetail[keys[idx]];
                    return (
                      <div 
                        key={day} 
                        className={`rounded py-1 text-sm border ${
                          isActive 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                            : "bg-zinc-50 text-zinc-400 border-zinc-200/50"
                        }`}
                      >
                        {day}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="mt-6 flex justify-end pt-4 border-t border-zinc-100">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedShiftDetail(null)}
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

