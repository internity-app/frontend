"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { getErrorMessage } from "@/lib/utils";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { TablePagination } from "@/components/ui/Table";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";

import {  Building2,  PlusCircle,  Globe,  Users2, BookmarkCheck } from "lucide-react";
import { CompaniesTableComponent } from "./_components/CompaniesTableComponent";
import PermissionGate from "@/components/auth/PermissionGate";
import { companyService } from "@/services";
import { Company, CompanyBranch, User, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";
import { toast } from "@/lib/toast";

export default function CompaniesPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();

  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");

  const initialSearch = searchParams.get("search") ?? "";
  const initialStatus = searchParams.get("partnership_status") ?? "";

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [filterStatus, setFilterStatus] = useState(initialStatus);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State using custom useModalState hook
  const { isOpen: isDetailOpen, selectedData: selectedCompanyDetail, setSelectedData: setSelectedCompanyDetail, openView: openDetailModal, closeModal: closeDetailModal } = useModalState<Company>();

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "error" | "warning" | "info";
    showCancel?: boolean;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "warning",
    showCancel: false,
    onConfirm: () => {}
  });

  // Quota Management Modal State
  const [quotaModal, setQuotaModal] = useState<{ isOpen: boolean; company: Company | null; quota: number }>({
    isOpen: false,
    company: null,
    quota: 0
  });

  const canRead = hasRole("Super Admin") || hasPermission("companies:read");
  const canCreate = hasRole("Super Admin") || hasPermission("companies:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("companies:update");
  const canDelete = hasRole("Super Admin") || hasPermission("companies:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan");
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
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [companiesResult, setCompaniesResult] = useState<{ data: Company[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isCompaniesLoading, setIsCompaniesLoading] = useState(true);

  const fetchCompaniesData = async (signal?: AbortSignal) => {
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
      const res = await companyService.getSchoolCompanies(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: currentPage, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setCompaniesResult({ data: fetchedData, pagination: meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error("Gagal mengambil data mitra industri:", err);
    } finally {
      setIsCompaniesLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchCompaniesData(controller.signal);
    return () => {
      controller.abort();
    };
  }, [currentPage, perPage, debouncedSearch, filterStatus, authLoading]);

  const companiesList = companiesResult?.data || [];
  const pagination = companiesResult?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: 10, from: 0, to: 0 };

  const handleEditCompany = (id: number) => {
    router.push(`/dashboard/companies/${id}/edit`);
  };

  const [isDeletingCompany, setIsDeletingCompany] = useState(false);
  const isDeletingCompanyRef = useRef(false);

  const handleDeleteCompany = (targetCompany: Company) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Kemitraan Perusahaan",
      message: `Apakah Anda yakin ingin menghapus mitra perusahaan '${targetCompany.name}' dari database sekolah?`,
      type: "error",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingCompanyRef.current) return;
        isDeletingCompanyRef.current = true;
        setIsDeletingCompany(true);
        try {
          await companyService.deleteSchoolCompany(targetCompany.id);
          toast.success("Data mitra perusahaan berhasil dihapus");
          fetchCompaniesData();
        } catch (err: unknown) {
          console.error(err);
          toast.error(getErrorMessage(err));
        } finally {
          isDeletingCompanyRef.current = false;
          setIsDeletingCompany(false);
          closeAlert();
        }
      }
    });
  };

  // Manage Quota modal open
  const handleManageQuota = (company: Company) => {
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
      await companyService.updateSchoolCompany(quotaModal.company.id, {
        student_quota: quotaModal.quota
      });
      toast.success(`Kuota penerimaan siswa untuk ${quotaModal.company.name} berhasil diperbarui menjadi ${quotaModal.quota}.`);
      fetchCompaniesData();
      setQuotaModal({ isOpen: false, company: null, quota: 0 });
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      isSubmittingQuotaRef.current = false;
      setIsSubmittingQuota(false);
    }
  };

  const getStatusLabel = (status?: string) => {
    const st = status || "Pending";
    if (st === "Active") return "Perusahaan Aktif";
    return st;
  };

  // Calculate sum of student quotas loaded on the current page
  const totalLoadedQuota = companiesList.reduce((acc: number, curr: Company) => acc + (curr.student_quota || 0), 0);
  const activeCompaniesCount = companiesList.filter((c: Company) => c.partnership_status === "Active").length;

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
          <form onSubmit={handleSaveQuota} className="space-y-4">
            <Input
              label="Kapasitas Kuota Siswa"
              type="number"
              min={0}
              required
              value={quotaModal.quota}
              onChange={(e) => setQuotaModal(prev => ({ ...prev, quota: parseInt(e.target.value) || 0 }))}
              placeholder="Jumlah maksimal siswa"
            />
            <div className="flex items-center gap-2">
              {[5, 10, 25].map(val => (
                <Button
                  key={val}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuotaModal(prev => ({ ...prev, quota: prev.quota + val }))}
                >
                  +{val} Kuota
                </Button>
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
        <PageHeader
          title="Kelola Perusahaan (DUDI)"
          subtitle="Daftarkan profil induk industri/instansi, kuota penerimaan siswa, serta kelola status hubungan kemitraan aktif."
          icon={Building2}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/companies/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <PlusCircle size={14} />
                Registrasi Mitra Perusahaan
              </Button>
            </PermissionGate>
          }
        />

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
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 flex-1">
          <SearchInput
            placeholder="Cari nama perusahaan..."
            value={searchTerm}
            onChange={setSearchTerm}
          />

          <Select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            options={[
              { value: "", label: "Semua Status Kemitraan" },
              { value: "Active", label: "Perusahaan Aktif" },
              { value: "Pending", label: "Pending" },
              { value: "Expired", label: "Expired" },
              { value: "Suspended", label: "Suspended" }
            ]}
          />
        </div>
      </div>

      {/* Tabel Data Card */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        <CompaniesTableComponent
          companies={companiesList}
          isLoading={isCompaniesLoading}
          canUpdate={canUpdate}
          canDelete={canDelete}
          isSchoolManagement={isSchoolManagement}
          currentPage={pagination.current_page}
          perPage={pagination.per_page}
          onEdit={(company) => router.push(`/dashboard/companies/${company.id}/edit`)}
          onDelete={handleDeleteCompany}
          onDetail={(company) => setSelectedCompanyDetail(company)}
          onManageBranches={(company) => router.push(`/dashboard/company/branches?company_id=${company.id}`)}
          onManageStaffs={(company) => router.push(`/dashboard/company/staffs?company_id=${company.id}`)}
          onManageShifts={(company) => router.push(`/dashboard/company/shifts?company_id=${company.id}`)}
          onManageSchedules={(company) => router.push(`/dashboard/company/schedules?company_id=${company.id}`)}
          onManageAllocations={(company) => router.push(`/dashboard/company/allocations?company_id=${company.id}`)}
          onManageQuota={handleManageQuota}
          getCompanyStatusBadge={(status) => (
            <Badge variant={status === "Active" ? "success" : status === "Pending" ? "warning" : "neutral"}>
              {status || "Aktif"}
            </Badge>
          )}
        />

        <TablePagination
          current_page={pagination.current_page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={companiesList.length}
          onPageChange={setCurrentPage}
          onPerPageChange={setPerPage}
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
                <div className="mt-1">
                  <Badge variant={selectedCompanyDetail.partnership_status === "Active" ? "success" : selectedCompanyDetail.partnership_status === "Pending" ? "warning" : "neutral"}>
                    {getStatusLabel(selectedCompanyDetail.partnership_status)}
                  </Badge>
                </div>
              </div>

              {selectedCompanyDetail.branches && selectedCompanyDetail.branches.length > 0 && (
                <div className="col-span-2 border-t border-zinc-100 pt-3">
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Cabang Perusahaan ({selectedCompanyDetail.branches.length})</span>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {selectedCompanyDetail.branches.map((b: CompanyBranch) => (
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
                    {selectedCompanyDetail.supervisors.map((s: User) => (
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
    </PermissionGate>
  );
}