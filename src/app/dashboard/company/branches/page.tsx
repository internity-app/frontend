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
  Building2, 
  PlusCircle, 
  Edit2, 
  Trash2, 
  Info, 
  MapPin,
  Calendar,
  Eye,
  X
} from "lucide-react";

export default function CompanyBranchesPage() {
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

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [perPage, setPerPage] = useState(15);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedBranchDetail, setSelectedBranchDetail] = useState<any>(null);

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

  const canRead = hasRole("Super Admin") || hasPermission("company-branches:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-branches:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-branches:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-branches:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Daftar Cabang & Geofence");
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
  const [branchesResult, setBranchesResult] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isBranchesLoading, setIsBranchesLoading] = useState(true);

  const fetchBranches = async () => {
    if (authLoading) return;
    try {
      setIsBranchesLoading(true);
      const params: Record<string, unknown> = { page: currentPage };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (companyId) params.company_id = companyId;

      const res = await api.get("/v1/company/branches", { params });
      setBranchesResult({
        data: res.data.data || [],
        pagination: res.data || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsBranchesLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, [currentPage, debouncedSearch, companyId, authLoading]);

  const branchesList = branchesResult.data;
  const pagination = branchesResult.pagination;

  const handleEditBranch = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/branches/${id}/edit?company_id=${companyId}` : `/dashboard/company/branches/${id}/edit`);
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeleteBranch = (targetBranch: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Kantor Cabang",
      message: `Apakah Anda yakin ingin menghapus kantor cabang '${targetBranch.name}'? Seluruh data koordinat geofence dan presensi terasosiasi akan terpengaruh.`,
      type: "warning",
      showCancel: true,
      confirmText: "Hapus Cabang",
      cancelText: "Batal",
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        closeAlert();
        try {
          await api.delete(`/v1/company/branches/${targetBranch.id}`);
          showToast("Berhasil Dihapus", `Kantor cabang '${targetBranch.name}' berhasil dihapus dari sistem.`, "success");
          fetchBranches();
        } catch (err: any) {
          console.error("Gagal menghapus cabang:", err);
          showToast(
            "Gagal Menghapus", 
            err.response?.data?.message || "Tidak dapat menghapus cabang ini karena masih terikat data penempatan aktif.", 
            "error"
          );
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
  };

  const getHolidayPolicyLabel = (policy: string) => {
    switch (policy) {
      case "ALL_HOLIDAYS":
        return "Seluruh Hari Libur";
      case "NATIONAL_HOLIDAYS":
        return "Hanya Hari Libur Nasional";
      case "NO_HOLIDAYS":
        return "Tanpa Hari Libur";
      default:
        return policy || "-";
    }
  };

  if (authLoading || isBranchesLoading) {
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
            <Building2 size={24} className="text-zinc-500 shrink-0" />
            Daftar Cabang & Geofence
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola data alamat operasional kantor cabang mitra industri beserta area radius koordinat (geofencing) presensi siswa.
          </p>
        </div>
        {canCreate && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches/create?company_id=${companyId}` : "/dashboard/company/branches/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <PlusCircle size={14} />
            Tambah Kantor Cabang
          </Button>
        )}
      </div>

      {/* SEARCH / FILTER CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full">
            <SearchInput
              placeholder="Cari nama kantor cabang atau alamat..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
        </div>
      </div>

      {/* DATA TABLE CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Cabang</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead>Koordinat GPS</TableHead>
                <TableHead>Radius Absensi</TableHead>
                <TableHead>Kebijakan Libur</TableHead>
                <TableHead className="w-28 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {branchesList && branchesList.length > 0 ? (
                branchesList.map((branch: any) => (
                  <TableRow key={branch.id}>
                    <TableCell className="font-bold text-zinc-950">{branch.name}</TableCell>
                    <TableCell className="max-w-xs truncate text-zinc-600" title={branch.address}>
                      {branch.address || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-600">
                      {branch.latitude && branch.longitude 
                        ? `${Number(branch.latitude).toFixed(6)}, ${Number(branch.longitude).toFixed(6)}` 
                        : "-"}
                    </TableCell>
                    <TableCell className="text-zinc-700">
                      {branch.geofence_radius ? `${branch.geofence_radius} meter` : "-"}
                    </TableCell>
                    <TableCell className="text-zinc-700">
                      {getHolidayPolicyLabel(branch.holiday_policy)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setSelectedBranchDetail(branch)}
                          className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                          title="Detail Kantor & Geofence"
                        >
                          <Eye size={14} />
                        </button>
                        {canUpdate && (
                          <button
                            onClick={() => handleEditBranch(branch.id)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Edit Kantor Cabang"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteBranch(branch)}
                            className="p-1.5 rounded-md bg-red-50 border border-transparent text-red-600 hover:bg-red-100 hover:border-red-200 transition cursor-pointer"
                            title="Hapus Kantor Cabang"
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
                  <TableCell colSpan={6} className="text-center py-10 text-zinc-400">
                    Belum ada data kantor cabang terdaftar.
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
            dataCount={branchesList.length}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* DETAIL MODAL POPUP */}
      {selectedBranchDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <div 
            onClick={() => setSelectedBranchDetail(null)}
            className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm transition-opacity"
          ></div>

          {/* Modal Container */}
          <div className="relative z-10 w-full max-w-lg rounded-lg border border-zinc-200 bg-white p-6 shadow-xl animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="text-primary" size={20} />
                <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                  Detail Kantor Cabang & Geofence
                </h3>
              </div>
              <button 
                onClick={() => setSelectedBranchDetail(null)}
                className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="mt-4 space-y-4 text-sm text-zinc-700">
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nama Kantor Cabang</span>
                <span className="text-zinc-900 font-bold text-base block">{selectedBranchDetail.name}</span>
              </div>

              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Alamat Lengkap</span>
                <span className="text-zinc-800 leading-relaxed block">{selectedBranchDetail.address || "-"}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Koordinat Latitude</span>
                  <span className="text-zinc-800 font-mono block">{selectedBranchDetail.latitude || "-"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Koordinat Longitude</span>
                  <span className="text-zinc-800 font-mono block">{selectedBranchDetail.longitude || "-"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Radius Geofence</span>
                  <span className="text-zinc-800 font-bold block">{selectedBranchDetail.geofence_radius ? `${selectedBranchDetail.geofence_radius} meter` : "-"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Kebijakan Hari Libur</span>
                  <span className="text-zinc-800 block">{getHolidayPolicyLabel(selectedBranchDetail.holiday_policy)}</span>
                </div>
              </div>

              {selectedBranchDetail.latitude && selectedBranchDetail.longitude && (
                <div className="pt-2">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${selectedBranchDetail.latitude},${selectedBranchDetail.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-secondary hover:text-secondary-hover font-semibold transition"
                  >
                    <MapPin size={14} />
                    Buka Titik Koordinat di Google Maps
                  </a>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="mt-6 flex justify-end pt-4 border-t border-zinc-100">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedBranchDetail(null)}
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
