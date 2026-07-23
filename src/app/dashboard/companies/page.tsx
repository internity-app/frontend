"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { getErrorMessage } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";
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
  Building2, 
  PlusCircle, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Info, 
  Globe, 
  Mail,
  Users2,
  BookmarkCheck,
  Plus,
  Eye,
  X,
  MapPin,
  Calendar
} from "lucide-react";
import { api } from "@/lib/api";

export default function CompaniesPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");

  // Read initial query params from URL
  const initialPage = Number(searchParams.get("page")) || 1;
  const initialSearch = searchParams.get("search") || "";
  const initialStatus = searchParams.get("partnership_status") || "";

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [filterStatus, setFilterStatus] = useState(initialStatus);
  const [perPage, setPerPage] = useState(10);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Sync state to URL Query Params
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
    if (currentPage > 1) params.set("page", String(currentPage));
    if (filterStatus) params.set("partnership_status", filterStatus);
    const queryStr = params.toString();
    router.replace(queryStr ? `${pathname}?${queryStr}` : pathname, { scroll: false });
  }, [debouncedSearch, currentPage, filterStatus, pathname, router]);

  // Detail Modal State
  const [selectedCompanyDetail, setSelectedCompanyDetail] = useState<any>(null);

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

  // Quota Management Modal State
  const [quotaModal, setQuotaModal] = useState<{ isOpen: boolean; company: any; quota: number }>({
    isOpen: false,
    company: null,
    quota: 0
  });

  const canRead = hasRole("Super Admin") || hasPermission("companies:read");
  const canCreate = hasRole("Super Admin") || hasPermission("companies:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("companies:update");
  const canDelete = hasRole("Super Admin") || hasPermission("companies:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan");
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
  const [companiesResult, setCompaniesResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isCompaniesLoading, setIsCompaniesLoading] = useState(true);

  const fetchCompanies = async (signal?: AbortSignal) => {
    if (authLoading) return;
    try {
      setIsCompaniesLoading(true);
      const params: Record<string, unknown> = { page: currentPage, per_page: perPage };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      if (filterStatus) {
        params.partnership_status = filterStatus;
      }
      const res = await api.get("/v1/school/companies", { params, signal });
      setCompaniesResult({
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      });
    } catch (err: any) {
      if (axios.isCancel(err)) return;
      console.error("Gagal mengambil data mitra industri:", err);
    } finally {
      setIsCompaniesLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchCompanies(controller.signal);
    return () => {
      controller.abort();
    };
  }, [currentPage, perPage, debouncedSearch, filterStatus, authLoading]);

  const companiesList = companiesResult.data;
  const pagination = companiesResult.pagination;

  const handleEditCompany = (id: number) => {
    router.push(`/dashboard/companies/${id}/edit`);
  };

  const [isDeletingCompany, setIsDeletingCompany] = useState(false);
  const isDeletingCompanyRef = useRef(false);

  const handleDeleteCompany = (targetCompany: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Kemitraan Perusahaan",
      message: `Apakah Anda yakin ingin menghapus mitra perusahaan '${targetCompany.name}' dari database sekolah?`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingCompanyRef.current) return;
        isDeletingCompanyRef.current = true;
        setIsDeletingCompany(true);
        try {
          await api.delete(`/v1/school/companies/${targetCompany.id}`);
          showToast("Berhasil", "Kemitraan perusahaan berhasil dihapus.", "success");
          fetchCompanies();
        } catch (err: any) {
          console.error("Failed to delete company:", err);
          const errorMsg = getErrorMessage(err, "Gagal menghapus data kemitraan perusahaan.");
          showToast("Gagal", errorMsg, "error");
        } finally {
          isDeletingCompanyRef.current = false;
          setIsDeletingCompany(false);
          closeAlert();
        }
      }
    });
  };

  // Manage Quota modal open
  const handleManageQuota = (company: any) => {
    setQuotaModal({
      isOpen: true,
      company,
      quota: company.student_quota || 0
    });
  };

  // Save student quota update
  const [isSubmittingQuota, setIsSubmittingQuota] = useState(false);
  const isSubmittingQuotaRef = useRef(false);

  const handleSaveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingQuotaRef.current || !quotaModal.company) return;
    isSubmittingQuotaRef.current = true;
    setIsSubmittingQuota(true);

    try {
      await api.put(`/v1/school/companies/${quotaModal.company.id}`, {
        student_quota: quotaModal.quota
      });
      showToast("Berhasil", `Kuota penerimaan siswa untuk ${quotaModal.company.name} berhasil diperbarui menjadi ${quotaModal.quota}.`, "success");
      setQuotaModal({ isOpen: false, company: null, quota: 0 });
      fetchCompanies();
    } catch (err: any) {
      console.error("Failed to update quota:", err);
      const errorMsg = err.response?.data?.message || "Gagal memperbarui kuota penerimaan.";
      showToast("Gagal", errorMsg, "error");
    } finally {
      isSubmittingQuotaRef.current = false;
      setIsSubmittingQuota(false);
    }
  };

  const getStatusBadge = (status?: string) => {
    const st = status || "Pending";
    if (st === "Active") {
      return "bg-emerald-100/60 text-emerald-800 border-emerald-200";
    }
    if (st === "Pending") {
      return "bg-amber-100/60 text-amber-800 border-amber-200";
    }
    if (st === "Expired") {
      return "bg-red-100/60 text-red-800 border-red-200";
    }
    return "bg-zinc-100 text-zinc-500 border-zinc-200";
  };

  const getStatusLabel = (status?: string) => {
    const st = status || "Pending";
    if (st === "Active") return "Perusahaan Aktif";
    return st;
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  // Calculate sum of student quotas loaded on the current page
  const totalLoadedQuota = companiesList.reduce((acc: number, curr: any) => acc + (curr.student_quota || 0), 0);
  const activeCompaniesCount = companiesList.filter((c: any) => c.partnership_status === "Active").length;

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

      {/* Modal Quick Update Kuota */}
      <Modal
        isOpen={quotaModal.isOpen}
        onClose={() => setQuotaModal({ isOpen: false, company: null, quota: 0 })}
        title="Update Kuota Penerimaan"
        size="md"
      >
        <div className="space-y-1.5 pb-2 text-sm text-zinc-500">
          Atur kapasitas kuota penempatan siswa PKL untuk <span className="font-semibold text-zinc-800">{quotaModal.company?.name}</span>.
        </div>

        <form onSubmit={handleSaveQuota} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-zinc-950">Kuota Penerimaan Siswa</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuotaModal(prev => ({ ...prev, quota: Math.max(0, prev.quota - 1) }))}
                className="h-10 w-10 border border-zinc-200 rounded-md bg-zinc-50 hover:bg-zinc-100 font-bold text-zinc-700 text-lg transition flex items-center justify-center select-none"
              >
                -
              </button>
              <input
                type="number"
                min={0}
                value={quotaModal.quota}
                onChange={(e) => setQuotaModal(prev => ({ ...prev, quota: Math.max(0, parseInt(e.target.value) || 0) }))}
                className="flex-1 h-10 rounded-md border border-zinc-200 px-3 py-2 text-center text-sm text-zinc-900 font-bold outline-none focus:border-zinc-500 transition"
              />
              <button
                type="button"
                onClick={() => setQuotaModal(prev => ({ ...prev, quota: prev.quota + 1 }))}
                className="h-10 w-10 border border-zinc-200 rounded-md bg-zinc-50 hover:bg-zinc-100 font-bold text-zinc-700 text-lg transition flex items-center justify-center select-none"
              >
                +
              </button>
            </div>
          </div>

          {/* Quick increment buttons */}
          <div className="flex gap-2">
            {[5, 10, 25].map(val => (
              <button
                key={val}
                type="button"
                onClick={() => setQuotaModal(prev => ({ ...prev, quota: prev.quota + val }))}
                className="flex-1 text-xs font-bold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded py-1.5 hover:bg-zinc-100 hover:text-zinc-900 transition cursor-pointer"
              >
                +{val} Kuota
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuotaModal({ isOpen: false, company: null, quota: 0 })}
              disabled={isSubmittingQuota}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSubmittingQuota}
            >
              {isSubmittingQuota ? "Menyimpan..." : "Simpan Kuota"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Building2 size={24} className="text-zinc-500 shrink-0" />
            Kelola Perusahaan (DUDI)
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Daftarkan profil induk industri/instansi, kuota penerimaan siswa, serta kelola status hubungan kemitraan aktif.
          </p>
        </div>
        { canCreate && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push("/dashboard/companies/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <PlusCircle size={14} />
            Registrasi Mitra Perusahaan
          </Button>
        )}
      </div>

      {/* Metrik Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Mitra Terdaftar"
          value={pagination.total}
          icon={Building2}
        />
        <StatCard
          title="Total Kuota Penerimaan"
          value={totalLoadedQuota}
          icon={Users2}
        />
        <StatCard
          title="Mitra Berstatus Aktif"
          value={activeCompaniesCount}
          icon={BookmarkCheck}
        />
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 flex-1">
          <SearchInput
            placeholder="Cari nama perusahaan..."
            value={searchTerm}
            onChange={setSearchTerm}
          />

          <div>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer font-medium"
            >
              <option value="">Semua Status Kemitraan</option>
              <option value="Active">Perusahaan Aktif</option>
              <option value="Pending">Pending</option>
              <option value="Expired">Expired</option>
              <option value="Suspended">Suspended</option>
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
        {isCompaniesLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isCompaniesLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">No</TableHead>
                <TableHead>Nama Perusahaan</TableHead>
                {isSchoolManagement && (
                  <TableHead className="text-center w-90">Kelola Operasional</TableHead>
                )}
                <TableHead>Email Kantor</TableHead>
                <TableHead>Website</TableHead>
                <TableHead className="text-center">Kuota Siswa</TableHead>
                <TableHead className="text-center w-36">Status Kemitraan</TableHead>
                <TableHead className="text-right w-32">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companiesList.length === 0 && !isCompaniesLoading ? (
                <TableRow>
                  <TableCell colSpan={isSchoolManagement ? 8 : 7} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada data mitra industri ditemukan. Sesuaikan kriteria pencarian Anda.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                companiesList.map((c: any, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      
                      <TableCell className="font-bold text-zinc-950">
                        {c.name}
                      </TableCell>

                      {isSchoolManagement && (
                        <TableCell className="text-center">
                          <div className="flex justify-center items-center gap-1">
                            <button
                              onClick={() => router.push(`/dashboard/company/branches?company_id=${c.id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 text-sm font-semibold transition cursor-pointer"
                              title="Kelola Cabang & Geofence"
                            >
                              <MapPin size={13} className="text-zinc-400 shrink-0" />
                              Cabang
                            </button>
                            <button
                              onClick={() => router.push(`/dashboard/company/shifts?company_id=${c.id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 text-sm font-semibold transition cursor-pointer"
                              title="Pengaturan Shift Kerja"
                            >
                              <Calendar size={13} className="text-zinc-400 shrink-0" />
                              Shift
                            </button>
                            <button
                              onClick={() => router.push(`/dashboard/company/staffs?company_id=${c.id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 text-sm font-semibold transition cursor-pointer"
                              title="Kelola Staf & Pembimbing"
                            >
                              <Users2 size={13} className="text-zinc-400 shrink-0" />
                              Staf
                            </button>
                            <button
                              onClick={() => router.push(`/dashboard/company/allocations?company_id=${c.id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 text-sm font-semibold transition cursor-pointer"
                              title="Alokasi Siswa"
                            >
                              <BookmarkCheck size={13} className="text-zinc-400 shrink-0" />
                              Alokasi
                            </button>
                          </div>
                        </TableCell>
                      )}

                      <TableCell className="font-mono text-sm text-zinc-900">
                        {c.email ? (
                          <a href={`mailto:${c.email}`} className="flex items-center gap-1 hover:text-zinc-700 transition">
                            <Mail size={12} className="text-zinc-400" />
                            {c.email}
                          </a>
                        ) : (
                          <span className="text-zinc-400 italic">Tidak ada</span>
                        )}
                      </TableCell>

                      <TableCell className="text-sm">
                        {c.website ? (
                          <a 
                            href={c.website.startsWith("http") ? c.website : `https://${c.website}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-950 transition underline"
                          >
                            <Globe size={12} className="text-zinc-400" />
                            Kunjungi Situs
                          </a>
                        ) : (
                          <span className="text-zinc-400 italic">Tidak ada</span>
                        )}
                      </TableCell>

                      <TableCell className="text-center font-bold text-zinc-900">
                        {c.student_quota} Siswa
                      </TableCell>

                      <TableCell className="text-center w-36">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${getStatusBadge(c.partnership_status)}`}>
                          {getStatusLabel(c.partnership_status)}
                        </span>
                      </TableCell>

                      <TableCell className="text-right w-32">
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={() => setSelectedCompanyDetail(c)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Detail Mitra"
                          >
                            <Eye size={13} />
                          </button>
                          {canUpdate && (
                            <>
                              <button
                                onClick={() => handleManageQuota(c)}
                                className="p-1.5 rounded-md border border-zinc-200 bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 transition cursor-pointer"
                                title="Atur Kuota"
                              >
                                <Plus size={13} />
                              </button>
                              <button
                                onClick={() => handleEditCompany(c.id)}
                                className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                                title="Edit Mitra"
                              >
                                <Edit2 size={13} />
                              </button>
                            </>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDeleteCompany(c)}
                              className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:text-red-700 transition cursor-pointer"
                              title="Hapus Mitra"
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
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={companiesList.length}
          onPageChange={(page) => setCurrentPage(page)}
          isLoading={isCompaniesLoading}
        />
      </div>

      {/* Detail Mitra Perusahaan Modal */}
      <Modal
        isOpen={selectedCompanyDetail !== null}
        onClose={() => setSelectedCompanyDetail(null)}
        title="Detail Mitra Industri"
        size="lg"
      >
        {selectedCompanyDetail && (
          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="border-b border-zinc-100 pb-3">
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nama Perusahaan</span>
              <h3 className="text-lg font-bold text-zinc-950">{selectedCompanyDetail.name}</h3>
            </div>

            <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
              <div>
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Email Kantor Pusat</span>
                <span className="font-semibold text-zinc-800 font-mono truncate block" title={selectedCompanyDetail.email}>
                  {selectedCompanyDetail.email || "-"}
                </span>
              </div>
              <div>
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Situs Web Resmi</span>
                {selectedCompanyDetail.website ? (
                  <a 
                    href={selectedCompanyDetail.website.startsWith("http") ? selectedCompanyDetail.website : `https://${selectedCompanyDetail.website}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="font-semibold text-zinc-800 hover:underline flex items-center gap-1 mt-0.5"
                  >
                    <Globe size={13} className="text-zinc-400" />
                    {selectedCompanyDetail.website}
                  </a>
                ) : (
                  <span className="text-zinc-400 italic mt-0.5 block">-</span>
                )}
              </div>

              <div>
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Kuota Penerimaan</span>
                <span className="font-bold text-zinc-800 text-sm block mt-0.5">
                  {selectedCompanyDetail.student_quota} Siswa ({selectedCompanyDetail.quota_remaining ?? selectedCompanyDetail.student_quota} Tersisa)
                </span>
              </div>
              <div>
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Kemitraan</span>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 mt-1 text-xs font-bold border ${getStatusBadge(selectedCompanyDetail.partnership_status)}`}>
                  {getStatusLabel(selectedCompanyDetail.partnership_status)}
                </span>
              </div>

              {selectedCompanyDetail.branches && selectedCompanyDetail.branches.length > 0 && (
                <div className="col-span-2 border-t border-zinc-100 pt-3">
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Cabang Perusahaan ({selectedCompanyDetail.branches.length})</span>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {selectedCompanyDetail.branches.map((b: any) => (
                      <div key={b.id} className="p-2 bg-zinc-50 border border-zinc-200 rounded flex justify-between items-center text-xs">
                        <span className="font-bold text-zinc-800">{b.name}</span>
                        <span className="text-zinc-500 font-mono">{b.address || "Tidak ada detail alamat"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedCompanyDetail.supervisors && selectedCompanyDetail.supervisors.length > 0 && (
                <div className="col-span-2 border-t border-zinc-100 pt-3">
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Pembimbing Lapangan (DUDI) ({selectedCompanyDetail.supervisors.length})</span>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {selectedCompanyDetail.supervisors.map((s: any) => (
                      <div key={s.id} className="p-2 bg-zinc-50 border border-zinc-200 rounded flex justify-between items-center text-xs">
                        <span className="font-bold text-zinc-800">{s.full_name || s.user?.full_name || "Pembimbing"}</span>
                        <span className="text-zinc-500 font-mono">{s.position || "Staff"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-zinc-100">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedCompanyDetail(null)}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
