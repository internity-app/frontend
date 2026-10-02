"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import { Plus, Layers } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { AssessmentTemplatesTableComponent as CompanyAssessmentTemplatesTableComponent } from "./_components/AssessmentTemplatesTableComponent";
import { CompanyAssessmentTemplate, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useCompanyAssessmentTemplatesQuery } from "@/hooks/queries/company/assessmentTemplatesQueries";
import { useCompanyOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";
import { useDeleteCompanyAssessmentTemplateMutation } from "@/hooks/mutations/company/assessmentTemplatesMutations";

export default function CompanyAssessmentTemplatesPage() {
  const { hasPermission, user } = useAuthStore();
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [templateToDelete, setTemplateToDelete] = useState<CompanyAssessmentTemplate | null>(null);

  const canRead = hasPermission("company-assessment-templates:read");
  const canCreate = hasPermission("company-assessment-templates:create");
  const canUpdate = hasPermission("company-assessment-templates:update");
  const canDelete = hasPermission("company-assessment-templates:delete");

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

  const { data: templatesQueryResult, isLoading, error } = useCompanyAssessmentTemplatesQuery(queryParams);
  const deleteCompanyTemplateMutation = useDeleteCompanyAssessmentTemplateMutation();

  const templatesList = useMemo(() => templatesQueryResult?.data || [], [templatesQueryResult?.data]);

  useEffect(() => {
    if (templatesQueryResult?.meta) {
      setPaginationMeta(templatesQueryResult.meta);
    }
  }, [templatesQueryResult, setPaginationMeta]);

  const fetchCompanyOptions = useCompanyOptionsFetcher();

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

        <PageHeader
          title="Template Penilaian Industri"
          subtitle="Kelola template penilaian siswa pkl, termasuk kriteria dan aspek penilaian."
          icon={Layers}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                onClick={() => router.push("/dashboard/company/assessment-templates/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Buat Template Baru
              </Button>
            </PermissionGate>
          }
        />

        

        <FilterContainer
          hasActiveFilters={!!search || !!selectedCompanyId}
          onReset={() => {
            setSearch("");
            setSelectedCompanyId("");
            setSelectedCompanyLabel("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className={user?.profile?.type !== "company" && !user?.company_id ? "" : "sm:col-span-2"}>
              <SearchInput
                placeholder="Cari nama template..."
                value={search}
                onChange={setSearch}
              />
            </div>

            {user?.profile?.type !== "company" && !user?.company_id && (
              <div>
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
              </div>
            )}
          </div>
        </FilterContainer>

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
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
