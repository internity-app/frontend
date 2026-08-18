"use client";
import dynamic from "next/dynamic";

import { useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import { PlusCircle, Calculator } from "lucide-react";
import { GradeRulesTableComponent } from "./_components/GradeRulesTableComponent";
const GradeRuleModal = dynamic(() => import("./_components/GradeRuleModal").then(mod => mod.GradeRuleModal), { ssr: false });
import { GradeRule, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { usePagination, useAlertModal, useModalState } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { useGradeRulesQuery } from "@/hooks/queries/useGradeRuleQueries";
import { useDeleteGradeRuleMutation } from "@/hooks/mutations/useGradeRuleMutations";
import AlertModal from "@/components/ui/AlertModal";
import { useDebounce } from "@/hooks/useDebounce";

export default function GradeRulesPage() {
  const { hasPermission } = useAuthStore();
  
  const canRead = hasPermission("assessment-templates:read");
  const canCreate = hasPermission("assessment-templates:create");
  const canUpdate = hasPermission("assessment-templates:update");
  const canDelete = hasPermission("assessment-templates:delete");

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: 10 });
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [ruleToDelete, setRuleToDelete] = useState<GradeRule | null>(null);

  const {
    isOpen: isModalOpen,
    mode: modalMode,
    selectedData: selectedRule,
    openCreate,
    openEdit,
    closeModal: closeRuleModal,
  } = useModalState<GradeRule>();

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [currentPage, perPage, debouncedSearch]);

  const { data: rulesQueryResult, isLoading, error } = useGradeRulesQuery(queryParams, canRead);
  const deleteMutation = useDeleteGradeRuleMutation();

  const rulesList = rulesQueryResult?.data || [];

  if (rulesQueryResult?.meta && rulesQueryResult.meta.total !== total) {
    setPaginationMeta(rulesQueryResult.meta);
  }

  const handleDelete = (rule: GradeRule) => {
    setRuleToDelete(rule);
    showAlert({
      title: "Hapus Aturan Predikat",
      message: `Apakah Anda yakin ingin menghapus predikat '${rule.predicate}' (${rule.min_score} - ${rule.max_score})?`,
      variant: "danger",
      confirmText: "Hapus Predikat",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!ruleToDelete) return;
    try {
      await deleteMutation.mutateAsync(ruleToDelete.id);
    } catch (error) {
      console.error(error);
    } finally {
      closeAlert();
      setRuleToDelete(null);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
          isLoading={deleteMutation.isPending}
        />

        <GradeRuleModal
          isOpen={isModalOpen}
          mode={modalMode}
          gradeRule={selectedRule}
          onClose={closeRuleModal}
        />

        <PageHeader
          title="Aturan Predikat Nilai"
          subtitle="Kelola rentang nilai dan predikat kelulusan untuk penilaian akhir PKL siswa."
          icon={Calculator}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                onClick={() => openCreate()}
                className="flex items-center gap-2"
              >
                <PlusCircle size={16} />
                <span>Tambah Predikat</span>
              </Button>
            </PermissionGate>
          }
        />

        <div className="rounded-lg border border-border bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:w-96">
              <SearchInput
                placeholder="Cari predikat atau deskripsi..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <GradeRulesTableComponent
            rules={rulesList}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={openEdit}
            onDelete={handleDelete}
            error={error as AxiosError<ApiErrorResponse> | null}
          />
          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={rulesList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
