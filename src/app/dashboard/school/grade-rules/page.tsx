"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import {  Calculator, Save } from "lucide-react";
import { GradeRulesTableComponent } from "./_components/GradeRulesTableComponent";
import { GradeRule, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { usePagination, useAlertModal } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { useGradeRulesQuery } from '@/hooks/queries/school/assessmentTemplatesQueries';
import { useDeleteGradeRuleMutation } from '@/hooks/mutations/school/assessmentTemplatesMutations';
import AlertModal from "@/components/ui/AlertModal";
import { useDebounce } from "@/hooks/useDebounce";

export default function GradeRulesPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  
  const canRead = hasPermission("grade-rules:read");
  const canCreate = hasPermission("grade-rules:create");
  const canUpdate = hasPermission("grade-rules:update");
  const canDelete = hasPermission("grade-rules:delete");

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: 10 });
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [ruleToDelete, setRuleToDelete] = useState<GradeRule | null>(null);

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

        <PageHeader
          title="Aturan Predikat Nilai"
          subtitle="Kelola rentang nilai dan predikat kelulusan untuk penilaian akhir PKL siswa."
          icon={Calculator}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                onClick={() => router.push("/dashboard/school/grade-rules/create")}
                className="flex items-center gap-2"
              >
                <Save size={14} />
                <span>Tambah Predikat</span>
              </Button>
            </PermissionGate>
          }
        />

                <FilterContainer
          hasActiveFilters={searchTerm.length > 0}
          onReset={() => setSearchTerm("")}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className="sm:col-span-2">
              <SearchInput
                placeholder="Cari predikat atau deskripsi..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <GradeRulesTableComponent
            rules={rulesList}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(rule) => router.push(`/dashboard/school/grade-rules/${rule.id}/edit`)}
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

