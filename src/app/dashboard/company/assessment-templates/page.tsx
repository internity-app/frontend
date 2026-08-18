"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import { companyService } from "@/services";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import { Plus, Layers, Building2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { AssessmentTemplatesTableComponent as CompanyAssessmentTemplatesTableComponent } from "./_components/AssessmentTemplatesTableComponent";
import { CompanyAssessmentTemplate, Company, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useCompanyTemplatesQuery } from "@/hooks/queries/useCompanyAssessmentTemplateQueries";
import { useDeleteCompanyTemplateMutation } from "@/hooks/mutations/useCompanyAssessmentTemplateMutations";

export default function CompanyAssessmentTemplatesPage() {
  const { hasPermission, user } = useAuthStore();
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [templateToDelete, setTemplateToDelete] = useState<CompanyAssessmentTemplate | null>(null);


  const canRead = hasPermission("company-assessment-templates:read");
  const canCreate = hasPermission("company-assessment-templates:create");
  const canUpdate = hasPermission("company-assessment-templates:update");
  const canDelete = hasPermission("company-assessment-templates:delete");

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCompanyId, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedCompanyId) p.company_id = selectedCompanyId;
    return p;
  }, [page, perPage, debouncedSearch, selectedCompanyId]);

  const { data: templatesQueryResult, isLoading, error } = useCompanyTemplatesQuery(queryParams, canRead);
  const deleteCompanyTemplateMutation = useDeleteCompanyTemplateMutation();

  const templatesList = useMemo(() => templatesQueryResult?.data || [], [templatesQueryResult?.data]);

  useEffect(() => {
    if (templatesQueryResult?.meta) {
      setPaginationMeta(templatesQueryResult.meta);
    }
  }, [templatesQueryResult, setPaginationMeta]);

  const fetchCompanyOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await companyService.getCompanies({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name,
    }));
  }, []);

  const totalTemplatesCount = total || templatesList.length;
  const totalCompaniesCount = useMemo(() => {
    return new Set(templatesList.map((t) => t.company_id || t.company?.id).filter(Boolean)).size;
  }, [templatesList]);

  const handleDeleteRequest = (item: CompanyAssessmentTemplate) => {
    setTemplateToDelete(item);
    showAlert({
      title: "Hapus Template Penilaian",
      message: `Apakah Anda yakin ingin menghapus template '${item.name}'? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Template",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!templateToDelete) return;
    try {
      await deleteCompanyTemplateMutation.mutateAsync(templateToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus template penilaian:", err);
    } finally {
      closeAlert();
      setTemplateToDelete(null);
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
          isLoading={deleteCompanyTemplateMutation.isPending}
        />

        {/* Page Header */}
        <PageHeader
          title="Template Penilaian Industri"
          subtitle="Kelola template penilaian siswa pkl, termasuk kriteria dan aspek penilaian."
          icon={Layers}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                onClick={() => router.push("/dashboard/company/assessment-templates/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Buat Template Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Template Industri" value={`${totalTemplatesCount} Template`} icon={Layers} />
          <StatCard title="Total Perusahaan" value={`${totalCompaniesCount} Perusahaan`} icon={Building2} />
        </div>

        {/* Filter Controls */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput
              placeholder="Cari nama template..."
              value={search}
              onChange={setSearch}
            />

            {user?.profile?.type !== "company" && !user?.company_id && (
              <AsyncSelect
                placeholder="Filter Berdasarkan Industri..."
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setSelectedCompanyId(val);
                  setSelectedCompanyLabel(opt?.label || "");
                }}
                fetchOptions={fetchCompanyOptions}
              />
            )}
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <CompanyAssessmentTemplatesTableComponent
            templates={templatesList}
            isLoading={isLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(item) => router.push(`/dashboard/company/assessment-templates/${item.id}/edit`)}
            onDelete={(item) => handleDeleteRequest(item)}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={templatesList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
