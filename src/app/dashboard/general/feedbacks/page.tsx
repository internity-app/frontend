"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FeedbacksTableComponent } from "./_components/FeedbacksTableComponent";
import { Feedback, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE, FEEDBACK_TARGET_ROLE_OPTIONS } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useFeedbacksQuery } from "@/hooks/queries/school/feedbacksQueries";
import { useDeleteFeedbackMutation } from '@/hooks/mutations/school/feedbacksMutations';
import { useExportFeedbacksReportMutation } from '@/hooks/mutations/school/reportsMutations';

import { Plus, FileText, Download, RefreshCw } from "lucide-react";

export default function SchoolFeedbacksPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [feedbackToDelete, setFeedbackToDelete] = useState<Feedback | null>(null);



  const canRead = hasPermission("feedbacks:read");
  const canCreate = hasPermission("feedbacks:create");
  const canUpdate = hasPermission("feedbacks:create");
  const canDelete = hasPermission("feedbacks:create");

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [targetRoleFilter, setTargetRoleFilter] = useState<string>("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, targetRoleFilter, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (targetRoleFilter) p.target_role = targetRoleFilter;
    return p;
  }, [page, perPage, debouncedSearch, targetRoleFilter]);

  const { data: feedbacksQueryResult, isLoading, error } = useFeedbacksQuery(queryParams, canRead);
  const deleteFeedbackMutation = useDeleteFeedbackMutation();

  const feedbacks: Feedback[] = feedbacksQueryResult?.data || [];

  useEffect(() => {
    if (feedbacksQueryResult?.meta) {
      setPaginationMeta(feedbacksQueryResult.meta);
    }
  }, [feedbacksQueryResult, setPaginationMeta]);

  const handleDeleteRequest = (item: Feedback) => {
    setFeedbackToDelete(item);
    showAlert({
      title: "Konfirmasi Hapus Feedback",
      message: `Apakah Anda yakin ingin menghapus formulir feedback "${item.title}"? Seluruh data pertanyaan dan tanggapan terkait akan terhapus secara permanen.`,
      variant: "danger",
      confirmText: "Hapus Feedback",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!feedbackToDelete) return;
    try {
      await deleteFeedbackMutation.mutateAsync(feedbackToDelete.id);
    } catch {
    } finally {
      closeAlert();
      setFeedbackToDelete(null);
    }
  };

  const exportFeedbackMutation = useExportFeedbacksReportMutation();
  const isExporting = exportFeedbackMutation.isPending;

  const handleExport = async (format: "excel" | "pdf" = "excel") => {
    try {
      await exportFeedbackMutation.mutateAsync({ params: queryParams, format });
    } catch {
      // Handled by TanStack mutation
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
          isLoading={deleteFeedbackMutation.isPending}
        />

        <PageHeader
          title="Kuesioner Feedback & Survei Kepuasan"
          subtitle="Kelola instrumen survei umpan balik pelaksanaan PKL untuk Siswa, Pembimbing Sekolah, dan Perusahaan Mitra."
          icon={FileText}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => handleExport("excel")}
                disabled={isExporting || feedbacks.length === 0}
                className="flex items-center gap-1.5 shrink-0"
              >
                {isExporting ? <RefreshCw size={16} className="animate-spin" /> : <Download size={16} />}
                Export Excel
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExport("pdf")}
                disabled={isExporting || feedbacks.length === 0}
                className="flex items-center gap-1.5 shrink-0"
              >
                {isExporting ? <RefreshCw size={16} className="animate-spin" /> : <FileText size={16} />}
                Export PDF
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  variant="teal-internity"
                  onClick={() => router.push("/dashboard/general/feedbacks/create")}
                  className="flex items-center gap-1.5 shrink-0"
                >
                  <Plus size={16} />
                  Buat Feedback Baru
                </Button>
              </PermissionGate>
            </div>
          }
        />

        <FilterContainer
          hasActiveFilters={!!(search || targetRoleFilter)}
          onReset={() => {
            setSearch("");
            setTargetRoleFilter("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <SearchInput
                placeholder="Cari judul feedback..."
                value={search}
                onChange={setSearch}
              />
            </div>

            <div>
              <Select
                value={targetRoleFilter}
                onChange={(e) => setTargetRoleFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Target Feedback" },
                  ...FEEDBACK_TARGET_ROLE_OPTIONS,
                ]}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <FeedbacksTableComponent
            feedbacks={feedbacks}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(item) => router.push(`/dashboard/general/feedbacks/${item.id}/edit`)}
            onDelete={(item) => handleDeleteRequest(item)}
            onDetail={(item) => router.push(`/dashboard/general/feedbacks/${item.id}`)}
            error={error as AxiosError<ApiErrorResponse> | null}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={feedbacks.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
