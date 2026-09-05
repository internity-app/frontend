"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Plus, FileText, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { QuestionnairesTableComponent } from "./_components/QuestionnairesTableComponent";
import { CompanyQuestionnaire, Company, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { AxiosError } from "axios";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useCompanyQuestionnairesQuery } from "@/hooks/queries/useCompanyQuestionnaireQueries";
import { useCompaniesQuery } from "@/hooks/queries/useCompanyQueries";
import { useDeleteCompanyQuestionnaireMutation } from "@/hooks/mutations/useCompanyQuestionnaireMutations";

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

  const { data: companiesData } = useCompaniesQuery({ per_page: 20 });
  const companies = useMemo(() => companiesData?.data || [], [companiesData?.data]);

  const fetchCompanyOptions = useCallback(async ({ search: query }: { search: string }) => {
    const filtered = query
      ? companies.filter((c: Company) => c.name.toLowerCase().includes(query.toLowerCase()))
      : companies;
    return filtered.map((c: Company) => ({
      value: String(c.id),
      label: c.name,
    }));
  }, [companies]);

  const totalQuestionnairesCount = total || questionnairesList.length;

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
                variant="solid"
                onClick={() => router.push("/dashboard/company/questionnaires/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Buat Kuesioner Baru
              </Button>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Kuesioner" value={`${totalQuestionnairesCount} Kuesioner`} icon={FileText} />
          <StatCard
            title="Status Kuesioner Aktif"
            value={questionnairesList.filter(q => q.is_active).length}
            icon={CheckCircle2}
          />
        </div>

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className={`grid grid-cols-1 gap-3 ${isCompany ? "sm:grid-cols-1" : "sm:grid-cols-2"}`}>
            <SearchInput
              placeholder="Cari judul kuesioner..."
              value={search}
              onChange={setSearch}
            />

            {!isCompany && (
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
            )}
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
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