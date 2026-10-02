"use client";
import dynamic from "next/dynamic";

import { useState, useEffect, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";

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
import Badge from "@/components/ui/Badge";
import FilterContainer from "@/components/ui/FilterContainer";

import { Building2, PlusCircle, UserPlus, UploadCloud, Send, Save } from "lucide-react";
import { CompaniesTableComponent } from "./_components/CompaniesTableComponent";
import { ImportCompanyModal } from "./_components/ImportCompanyModal";
const CompanyDetailModal = dynamic(() => import("./_components/CompanyDetailModal").then(mod => mod.CompanyDetailModal), { ssr: false });
import PermissionGate from "@/components/auth/PermissionGate";
import { AxiosError } from "axios";
import { Company, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useAlertModal } from "@/hooks";
import { useSchoolCompaniesQuery } from "@/hooks/queries/company/companiesQueries";
import { useDeleteSchoolCompanyMutation, useUpdateSchoolCompanyMutation } from "@/hooks/mutations/company/companiesMutations";
import { ROLE_IDS } from "@/constants/roles";

export default function CompaniesPage() {
  const { hasPermission, hasRole, hasRoleType } = useAuthStore();

  const router = useRouter();
  const searchParams = useSearchParams();

  const isSchoolManagement = hasRole(ROLE_IDS.SUPER_ADMIN) || hasRoleType("school");

  const initialSearch = searchParams.get("search") ?? "";
  const initialStatus = searchParams.get("partnership_status") ?? "";

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [filterStatus, setFilterStatus] = useState(initialStatus);

  const debouncedSearch = useDebounce(searchTerm, 400);

  const { selectedData: selectedCompanyDetail, setSelectedData: setSelectedCompanyDetail } = useModalState<Company>();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);

  const [quotaModal, setQuotaModal] = useState<{ isOpen: boolean; company: Company | null; quota: number }>({
    isOpen: false,
    company: null,
    quota: 0,
  });

  const canRead = hasPermission("companies:read");
  const canCreate = hasPermission("companies:create");
  const canUpdate = hasPermission("companies:update");
  const canDelete = hasPermission("companies:delete");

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

  const { data: companiesQueryResult, isLoading: isCompaniesLoading, error } = useSchoolCompaniesQuery(queryParams);
  const deleteCompanyMutation = useDeleteSchoolCompanyMutation();
  const updateCompanyMutation = useUpdateSchoolCompanyMutation();

  const companiesList = companiesQueryResult?.data || [];

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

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

  const handleManageQuota = (company: Company) => {
    setQuotaModal({
      isOpen: true,
      company,
      quota: company.student_quota || 0,
    });
  };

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

        <Modal isOpen={quotaModal.isOpen}
          onClose={() => setQuotaModal({ isOpen: false, company: null, quota: 0 })}
          title="Update Kuota Penerimaan"
          size="md">
          <div className="space-y-1.5 pb-2 text-sm text-slate-500">
            Atur kapasitas kuota penempatan siswa PKL untuk <span className="font-semibold text-navy-internity">{quotaModal.company?.name}</span>.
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
                  onClick={() => setQuotaModal((prev) => ({ ...prev, quota: prev.quota + val }))}
                >
                  +{val} Kuota
                </Button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuotaModal({ isOpen: false, company: null, quota: 0 })}
                disabled={updateCompanyMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="teal-internity"
                isLoading={updateCompanyMutation.isPending}
              >
                  <Save size={14} />
                  Simpan Kuota</Button>
            </div>
          </form>
        </Modal>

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
                  onClick={() => router.push("/dashboard/school/companies/create-admin")}
                  className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto shadow-sm"
                >
                  <UserPlus size={14} className="text-teal-internity" />
                  Buat Akun Admin
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setIsImportModalOpen(true)}
                  className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto shadow-sm"
                >
                  <UploadCloud size={14} className="text-teal-internity" />
                  Impor Data
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => router.push("/dashboard/school/companies/invitations")}
                  className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto shadow-sm"
                >
                  <Send size={14} className="text-teal-internity" />
                  Kelola Undangan
                </Button>
                <Button
                  variant="teal-internity"
                  size="md"
                  onClick={() => router.push("/dashboard/school/companies/create")}
                  className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto shadow-sm"
                >
                  <PlusCircle size={14} />
                  Registrasi Mitra Perusahaan
                </Button>
              </div>
            </PermissionGate>
          }
        />

        

                <FilterContainer
          hasActiveFilters={searchTerm.length > 0 || filterStatus !== ""}
          onReset={() => {
            setSearchTerm("");
            setFilterStatus("");
            setCurrentPage(1);
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <SearchInput
                placeholder="Cari nama perusahaan..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>

            <div>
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
        </FilterContainer>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
          <CompaniesTableComponent
            companies={companiesList}
            isLoading={isCompaniesLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            isSchoolManagement={isSchoolManagement}
            currentPage={currentPage}
            perPage={perPage}
            onEdit={(company) => router.push(`/dashboard/school/companies/${company.id}/edit`)}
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

        <CompanyDetailModal 
          companyId={selectedCompanyDetail ? Number(selectedCompanyDetail.id) : null} 
          onClose={() => setSelectedCompanyDetail(null)} 
        />
        <ImportCompanyModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
        />
      </div>
    </PermissionGate>
  );
}
