"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";

import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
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

import { Building2, PlusCircle, Globe, BookmarkCheck, UserCog, UserPlus } from "lucide-react";
import { CompaniesTableComponent } from "./_components/CompaniesTableComponent";
import { CreateCompanyAdminModal } from "./_components/CreateCompanyAdminModal";
import PermissionGate from "@/components/auth/PermissionGate";
import { Company, CompanyBranch, QueryParams } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useAlertModal } from "@/hooks";
import { useCompaniesQuery } from "@/hooks/queries/useCompanyQueries";
import { useDeleteCompanyMutation, useUpdateCompanyMutation } from "@/hooks/mutations/useCompanyMutations";

export default function CompaniesPage() {
  const { hasPermission, hasRole, hasRoleType } = useAuth();

  const router = useRouter();
  const searchParams = useSearchParams();

  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school") ;

  const initialSearch = searchParams.get("search") ?? "";
  const initialStatus = searchParams.get("partnership_status") ?? "";

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [filterStatus, setFilterStatus] = useState(initialStatus);

  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State using custom useModalState hook
  const { selectedData: selectedCompanyDetail, setSelectedData: setSelectedCompanyDetail } = useModalState<Company>();

  // Alert Modal Hook
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);

  // Quota Management Modal State
  const [quotaModal, setQuotaModal] = useState<{ isOpen: boolean; company: Company | null; quota: number }>({
    isOpen: false,
    company: null,
    quota: 0,
  });

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  const canRead = hasPermission("companies:read");
  const canCreate = hasPermission("companies:create");
  const canUpdate = hasPermission("companies:update");
  const canDelete = hasPermission("companies:delete");


  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, setCurrentPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (filterStatus) p.partnership_status = filterStatus;
    return p;
  }, [currentPage, perPage, debouncedSearch, filterStatus]);

  const { data: companiesQueryResult, isLoading: isCompaniesLoading } = useCompaniesQuery(queryParams);
  const deleteCompanyMutation = useDeleteCompanyMutation();
  const updateCompanyMutation = useUpdateCompanyMutation();

  const companiesList = companiesQueryResult?.data || [];

  useEffect(() => {
    if (companiesQueryResult?.meta) {
      setPaginationMeta(companiesQueryResult.meta);
    }
  }, [companiesQueryResult, setPaginationMeta]);

  const handleDeleteCompany = (targetCompany: Company) => {
    setCompanyToDelete(targetCompany);
    showAlert({
      title: "Hapus Kemitraan Perusahaan",
      message: `Apakah Anda yakin ingin menghapus mitra perusahaan '${targetCompany.name}' dari database sekolah?`,
      variant: "danger",
      confirmText: "Hapus Perusahaan",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!companyToDelete) return;
    try {
      await deleteCompanyMutation.mutateAsync(companyToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus mitra perusahaan:", err);
    } finally {
      closeAlert();
      setCompanyToDelete(null);
    }
  };

  // Manage Quota modal open
  const handleManageQuota = (company: Company) => {
    setQuotaModal({
      isOpen: true,
      company,
      quota: company.student_quota || 0,
    });
  };

  // Save student quota update
  const handleSaveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotaModal.company) return;

    try {
      await updateCompanyMutation.mutateAsync({
        id: quotaModal.company.id,
        payload: {
          student_quota: quotaModal.quota,
        },
      });
      setQuotaModal({ isOpen: false, company: null, quota: 0 });
    } catch (err: unknown) {
      console.error("Gagal memperbarui kuota perusahaan:", err);
    }
  };

  const getStatusLabel = (status?: string) => {
    const st = status || "Pending";
    if (st === "Active") return "Perusahaan Aktif";
    return st;
  };

  // Calculate sum of student quotas loaded on the current page
  const activeCompaniesCount = companiesList.filter((c: Company) => c.partnership_status === "Active").length;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
          onClose={closeAlert}
          isLoading={deleteCompanyMutation.isPending}
        />

        {/* Modal Quick Update Kuota */}
        <Modal
          isOpen={quotaModal.isOpen}
          onClose={() => setQuotaModal({ isOpen: false, company: null, quota: 0 })}
          title="Update Kuota Penerimaan"
          size="md"
        >
          <div className="space-y-1.5 pb-2 text-sm text-text-muted">
            Atur kapasitas kuota penempatan siswa PKL untuk <span className="font-semibold text-navy">{quotaModal.company?.name}</span>.
          </div>
          <form onSubmit={handleSaveQuota} className="space-y-4">
            <Input
              label="Kapasitas Kuota Siswa"
              type="number"
              min={0}
              required
              value={quotaModal.quota}
              onChange={(e) => setQuotaModal((prev) => ({ ...prev, quota: parseInt(e.target.value) || 0 }))}
              placeholder="Jumlah maksimal siswa"
            />
            <div className="flex items-center gap-2">
              {[5, 10, 25].map((val) => (
                <Button
                  key={val}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuotaModal((prev) => ({ ...prev, quota: prev.quota + val }))}
                >
                  +{val} Kuota
                </Button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuotaModal({ isOpen: false, company: null, quota: 0 })}
                disabled={updateCompanyMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                isLoading={updateCompanyMutation.isPending}
              >
                Simpan Kuota
              </Button>
            </div>
          </form>
        </Modal>

        {/* Header Halaman */}
        <PageHeader
          title="Kelola Perusahaan Mitra"
          subtitle="Daftarkan profil induk industri, kuota penerimaan siswa, serta kelola status hubungan kemitraan aktif."
          icon={Building2}
          action={
            <PermissionGate canAccess={canCreate}>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setIsAdminModalOpen(true)}
                  className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto shadow-sm"
                >
                  <UserPlus size={14} className="text-teal" />
                  Buat Akun Admin
                </Button>
                <Button
                  variant="solid"
                  size="md"
                  onClick={() => router.push("/dashboard/companies/create")}
                  className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto shadow-sm"
                >
                  <PlusCircle size={14} />
                  Registrasi Mitra Perusahaan
                </Button>
              </div>
            </PermissionGate>
          }
        />

        {/* Metrik Statistik */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            title="Total Perusahaan Terdaftar"
            value={total}
            icon={Building2}
          />
          <StatCard
            title="Perusahaan Berstatus Aktif"
            value={activeCompaniesCount}
            icon={BookmarkCheck}
          />
        </div>

        {/* Filter & Pencarian */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-border p-4 rounded-lg shadow-sm">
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
                { value: "Suspended", label: "Suspended" },
              ]}
            />
          </div>
        </div>

        {/* Tabel Data Card */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <CompaniesTableComponent
            companies={companiesList}
            isLoading={isCompaniesLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            isSchoolManagement={isSchoolManagement}
            currentPage={currentPage}
            perPage={perPage}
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
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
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
              <div className="border-b border-border pb-3">
                <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Nama Perusahaan</span>
                <h3 className="text-lg font-bold text-navy">{selectedCompanyDetail.name}</h3>
              </div>

              <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
                <div>
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Email Kantor Pusat</span>
                  <span className="font-semibold text-navy font-mono truncate block" title={selectedCompanyDetail.email || undefined}>
                    {selectedCompanyDetail.email || "-"}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Situs Web Resmi</span>
                  {selectedCompanyDetail.website ? (
                    <a
                      href={selectedCompanyDetail.website.startsWith("http") ? selectedCompanyDetail.website : `https://${selectedCompanyDetail.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-navy hover:underline flex items-center gap-1 mt-0.5"
                    >
                      <Globe size={13} className="text-text-muted" />
                      {selectedCompanyDetail.website}
                    </a>
                  ) : (
                    <span className="text-text-muted italic mt-0.5 block">-</span>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Kuota Penerimaan</span>
                  <span className="font-bold text-navy text-sm block mt-0.5">
                    {selectedCompanyDetail.student_quota} Siswa
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Status Kemitraan</span>
                  <div className="mt-1">
                    <Badge variant={selectedCompanyDetail.partnership_status === "Active" ? "success" : selectedCompanyDetail.partnership_status === "Pending" ? "warning" : "neutral"}>
                      {getStatusLabel(selectedCompanyDetail.partnership_status)}
                    </Badge>
                  </div>
                </div>

                <div className="col-span-2">
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Admin Utama Perusahaan</span>
                  <div className="mt-1 p-3 bg-bg border border-border rounded-lg flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-blue/10 text-blue flex items-center justify-center shrink-0">
                      <UserCog size={16} />
                    </div>
                    {selectedCompanyDetail.admin_supervisor ? (
                      <div>
                        <div className="font-bold text-navy text-sm">{selectedCompanyDetail.admin_supervisor.full_name || selectedCompanyDetail.admin_supervisor.username || "Admin"}</div>
                        <div className="text-xs text-text-muted font-mono">{selectedCompanyDetail.admin_supervisor.email || "-"}</div>
                      </div>
                    ) : (
                      <span className="text-sm text-text-muted italic">Belum ada admin utama</span>
                    )}
                  </div>
                </div>

                {selectedCompanyDetail.branches && selectedCompanyDetail.branches.length > 0 && (
                  <div className="col-span-2 border-t border-border pt-3">
                    <span className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">Cabang Perusahaan ({selectedCompanyDetail.branches.length})</span>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                      {selectedCompanyDetail.branches.map((b: CompanyBranch) => (
                        <div key={b.id} className="p-2 bg-bg border border-border rounded flex justify-between items-center text-xs">
                          <span className="font-bold text-navy">{b.name}</span>
                          <span className="text-text-muted font-mono">{b.address || "Tidak ada detail alamat"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}


              </div>

              <div className="flex items-center justify-end pt-4 border-t border-border">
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

        <CreateCompanyAdminModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
        />
      </div>
    </PermissionGate>
  );
}