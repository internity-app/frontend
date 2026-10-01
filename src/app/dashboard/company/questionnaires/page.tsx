"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Plus, FileText } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { QuestionnairesTableComponent } from "./_components/QuestionnairesTableComponent";
import { CompanyQuestionnaire, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { AxiosError } from "axios";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useCompanyQuestionnairesQuery } from "@/hooks/queries/company/questionnairesQueries";
import { useCompanyOptionsFetcher } from "@/hooks/queries/global/selectOptionsQueries";
import { useDeleteCompanyQuestionnaireMutation } from "@/hooks/mutations/company/questionnairesMutations";

export default function CompanyQuestionnairesPage() {
  const { hasPermission, hasRoleType, user } = useAuthStore();
  const router = useRouter();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [questionnaireToDelete, setQuestionnaireToDelete] = useState<CompanyQuestionnaire | null>(null);

  const canRead = hasPermission("company-questionnaires:read");
  const canCreate = hasPermission("company-questionnaires:create");
  const canUpdate = hasPermission("company-questionnaires:update");
  const canDelete = hasPermission("company-questionnaires:delete");

  const userCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompany = hasRoleType("company") || !!userCompanyId;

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
    if (isCompany && userCompanyId) {
      p.company_id = String(userCompanyId);
    } else if (selectedCompanyId) {
      p.company_id = selectedCompanyId;
    }
    return p;
  }, [page, perPage, debouncedSearch, selectedCompanyId, isCompany, userCompanyId]);

  const { data: questionnairesQueryResult, isLoading, error: questionnairesQueryError } = useCompanyQuestionnairesQuery(queryParams, canRead);
  const deleteQuestionnaireMutation = useDeleteCompanyQuestionnaireMutation();

  const questionnairesList: CompanyQuestionnaire[] = questionnairesQueryResult?.data || [];

  useEffect(() => {
    if (questionnairesQueryResult?.meta) {
      setPaginationMeta(questionnairesQueryResult.meta);
    }
  }, [questionnairesQueryResult, setPaginationMeta]);

  const fetchCompanyOptions = useCompanyOptionsFetcher();

  const handleDeleteRequest = (item: CompanyQuestionnaire) => {
    setQuestionnaireToDelete(item);
    showAlert({
      title: "Konfirmasi Hapus Kuesioner",
      message: `Apakah Anda yakin ingin menghapus kuesioner '${item.title}'? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Kuesioner",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!questionnaireToDelete) return;
    try {
      await deleteQuestionnaireMutation.mutateAsync(questionnaireToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus kuesioner:", err);
    } finally {
      closeAlert();
      setQuestionnaireToDelete(null);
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
          isLoading={deleteQuestionnaireMutation.isPending}
        />

        <PageHeader
          title="Kelola Kuesioner Industri"
          subtitle="Susun kuesioner industri untuk di isi siswa pkl."
          icon={FileText}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                onClick={() => router.push("/dashboard/company/questionnaires/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Buat Kuesioner Baru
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
            <div className={isCompany ? "sm:col-span-2" : ""}>
              <SearchInput
                placeholder="Cari judul kuesioner..."
                value={search}
                onChange={setSearch}
              />
            </div>

            {!isCompany && (
              <div>
                <AsyncSelect
                  placeholder="Filter Perusahaan..."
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
          <QuestionnairesTableComponent
            questionnaires={questionnairesList}
            isLoading={isLoading}
            error={questionnairesQueryError as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(item) => router.push(`/dashboard/company/questionnaires/${item.id}/edit`)}
            onDelete={(item) => handleDeleteRequest(item)}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={questionnairesList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
