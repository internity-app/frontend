"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FeedbacksTableComponent } from "./_components/FeedbacksTableComponent";
import { Feedback, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE, FEEDBACK_TARGET_ROLE_OPTIONS } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useFeedbacksQuery } from "@/hooks/queries/useFeedbackQueries";
import { useDeleteFeedbackMutation } from "@/hooks/mutations/useFeedbackMutations";
import { handleSyncExport } from "@/lib/export";
import { feedbackService } from "@/services/feedbackService";

import { Plus, FileText, CheckCircle2, Download, RefreshCw } from "lucide-react";

export default function SchoolFeedbacksPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [feedbackToDelete, setFeedbackToDelete] = useState<Feedback | null>(null);



  const canRead = hasPermission("feedbacks:read");
  const canCreate = hasPermission("feedbacks:create");
  const canUpdate = hasPermission("feedbacks:update");
  const canDelete = hasPermission("feedbacks:delete");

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

  const totalFeedbacksCount = total || feedbacks.length;
  const activeFeedbacksCount = feedbacks.filter((f) => f.is_active).length;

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

  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: "excel" | "pdf" = "excel") => {
    setIsExporting(true);
    try {
      await handleSyncExport({
        triggerExport: () => feedbackService.exportFeedbacksReport({ ...queryParams, format }),
        defaultFilename: format === "pdf" ? "rekap-feedback.pdf" : "rekap-feedback.xlsx",
        successMessage: `Data balasan feedback (${format.toUpperCase()}) berhasil diekspor.`,
      });
    } catch {
    } finally {
      setIsExporting(false);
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
                  variant="solid"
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Formulir Feedback" value={totalFeedbacksCount} icon={FileText} />
          <StatCard title="Status Formulir Feedback Aktif" value={activeFeedbacksCount} icon={CheckCircle2} />
        </div>

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput
              placeholder="Cari judul feedback..."
              value={search}
              onChange={setSearch}
            />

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

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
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
