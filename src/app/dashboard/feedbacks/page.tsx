"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FeedbacksTableComponent } from "./_components/FeedbacksTableComponent";
import { Feedback } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useFeedbacksQuery } from "@/hooks/queries/useFeedbackQueries";
import { useDeleteFeedbackMutation } from "@/hooks/mutations/useFeedbackMutations";

import { Plus, FileText, CheckCircle2, Users } from "lucide-react";

export default function SchoolFeedbacksPage() {
  const { hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [feedbackToDelete, setFeedbackToDelete] = useState<Feedback | null>(null);

  useEffect(() => {
    setHeaderTitle("Feedback Evaluasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("feedbacks:read");
  const canCreate = hasPermission("feedbacks:create");
  const canUpdate = hasPermission("feedbacks:update");
  const canDelete = hasPermission("feedbacks:delete");

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [targetRoleFilter, setTargetRoleFilter] = useState<string>("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, targetRoleFilter, setPage]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (targetRoleFilter) p.target_role = targetRoleFilter;
    return p;
  }, [page, perPage, debouncedSearch, targetRoleFilter]);

  const { data: feedbacksQueryResult, isLoading } = useFeedbacksQuery(queryParams, canRead);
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
      message: `Apakah Anda yakin ingin menghapus formulir feedback "${item.title || "Feedback PKL"}"? Seluruh data pertanyaan dan tanggapan terkait akan terhapus secara permanen.`,
      variant: "danger",
      confirmText: "Hapus Feedback",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!feedbackToDelete) return;
    try {
      await deleteFeedbackMutation.mutateAsync(feedbackToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus feedback:", err);
    } finally {
      closeAlert();
      setFeedbackToDelete(null);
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

        {/* Page Header */}
        <PageHeader
          title="Kuesioner Feedback & Survei Kepuasan"
          subtitle="Kelola instrumen survei umpan balik pelaksanaan PKL untuk Siswa, Pembimbing Sekolah, dan Perusahaan Mitra."
          icon={FileText}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                onClick={() => router.push("/dashboard/feedbacks/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Buat Feedback Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Formulir Feedback" value={totalFeedbacksCount} icon={FileText} />
          <StatCard title="Status Form Aktif" value={activeFeedbacksCount} icon={CheckCircle2} />
          <StatCard title="Sasaran Responden" value="Siswa, DUDI & Guru" icon={Users} />
        </div>

        {/* Filter Controls */}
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
                { value: "", label: "Semua Target Sasaran" },
                { value: "Student", label: "Siswa Magang / PKL" },
                { value: "Supervisor", label: "Guru Pembimbing Sekolah" },
                { value: "Industry", label: "Pembimbing Industri (DUDI)" },
              ]}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <FeedbacksTableComponent
            feedbacks={feedbacks}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(item) => router.push(`/dashboard/feedbacks/${item.id}/edit`)}
            onDelete={(item) => handleDeleteRequest(item)}
            onDetail={(item) => router.push(`/dashboard/feedbacks/${item.id}`)}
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
