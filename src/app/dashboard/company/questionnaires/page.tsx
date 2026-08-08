"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { companyService } from "@/services";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Plus, FileText, HelpCircle, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { QuestionnairesTableComponent } from "./_components/QuestionnairesTableComponent";
import { CompanyQuestionnaire, Company } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useCompanyQuestionnairesQuery } from "@/hooks/queries/useCompanyQuestionnaireQueries";
import { useDeleteCompanyQuestionnaireMutation } from "@/hooks/mutations/useCompanyQuestionnaireMutations";

export default function CompanyQuestionnairesPage() {
  const { hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [questionnaireToDelete, setQuestionnaireToDelete] = useState<CompanyQuestionnaire | null>(null);

  const canRead = hasPermission("company-questionnaires:read");
  const canCreate = hasPermission("company-questionnaires:create");
  const canUpdate = hasPermission("company-questionnaires:update");
  const canDelete = hasPermission("company-questionnaires:delete");

  useEffect(() => {
    setHeaderTitle("Kuesioner Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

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
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedCompanyId) p.company_id = selectedCompanyId;
    return p;
  }, [page, perPage, debouncedSearch, selectedCompanyId]);

  const { data: questionnairesQueryResult, isLoading } = useCompanyQuestionnairesQuery(queryParams, canRead);
  const deleteQuestionnaireMutation = useDeleteCompanyQuestionnaireMutation();

  const questionnairesList: CompanyQuestionnaire[] = questionnairesQueryResult?.data || [];

  useEffect(() => {
    if (questionnairesQueryResult?.meta) {
      setPaginationMeta(questionnairesQueryResult.meta);
    }
  }, [questionnairesQueryResult, setPaginationMeta]);

  const fetchCompanyOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await companyService.getCompanies({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name
    }));
  }, []);

  const totalQuestionnairesCount = total || questionnairesList.length;
  const totalQuestionsCount = questionnairesList.reduce((acc: number, q: CompanyQuestionnaire) => acc + (q.questions?.length || 0), 0);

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

        {/* Page Header */}
        <PageHeader
          title="Kelola Master Kuesioner Industri"
          subtitle="Susun instrumen kuesioner kepuasan, survei umpan balik, dan evaluasi berkala untuk pembimbing industri."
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

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Master Kuesioner" value={totalQuestionnairesCount} icon={FileText} />
          <StatCard title="Total Pertanyaan Terdaftar" value={`${totalQuestionsCount} Butir Soal`} icon={HelpCircle} />
          <StatCard
            title="Status Kuesioner Aktif"
            value={questionnairesList.filter(q => q.is_active).length}
            icon={CheckCircle2}
          />
        </div>

        {/* Filter Controls */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput
              placeholder="Cari judul kuesioner..."
              value={search}
              onChange={setSearch}
            />

            <AsyncSelect
              placeholder="Filter Perusahaan Mitra..."
              value={selectedCompanyId}
              initialLabel={selectedCompanyLabel}
              onChange={(val, opt) => {
                setSelectedCompanyId(val);
                setSelectedCompanyLabel(opt?.label || "");
              }}
              fetchOptions={fetchCompanyOptions}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <QuestionnairesTableComponent
            questionnaires={questionnairesList}
            isLoading={isLoading}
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