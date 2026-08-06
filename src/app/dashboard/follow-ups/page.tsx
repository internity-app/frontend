"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useAlertModal } from "@/hooks/useAlertModal";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";

import { Plus, MessageSquareWarning, CheckCircle2, AlertCircle } from "lucide-react";
import { FollowUp } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useModalState } from "@/hooks";
import { useFollowUpsQuery } from "@/hooks/queries/useFollowUpQueries";
import { useDeleteFollowUpMutation } from "@/hooks/mutations/useFollowUpMutations";

import { FollowUpsTableComponent } from "./_components/FollowUpsTableComponent";

const categoryLabels: Record<string, string> = {
  Recommendation: "Rekomendasi",
  Coaching: "Pembinaan",
  Note: "Catatan",
  Evaluation: "Evaluasi",
};

export default function FollowUpsPage() {
  const { hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [followUpToDelete, setFollowUpToDelete] = useState<number | string | null>(null);

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan (Tindak Lanjut)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("follow-ups:read");
  const canCreate = hasPermission("follow-ups:create");
  const canUpdate = hasPermission("follow-ups:update");
  const canDelete = hasPermission("follow-ups:delete");

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { selectedData: selectedFollowUp, setSelectedData: setSelectedFollowUp } = useModalState<FollowUp>();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter, setPage]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (categoryFilter) p.category = categoryFilter;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [page, perPage, debouncedSearch, categoryFilter, statusFilter]);

  const { data: followUpsQueryResult, isLoading } = useFollowUpsQuery(queryParams, canRead);
  const deleteFollowUpMutation = useDeleteFollowUpMutation();

  const followUps = useMemo(() => followUpsQueryResult?.data || [], [followUpsQueryResult]);

  useEffect(() => {
    if (followUpsQueryResult?.meta) {
      setPaginationMeta(followUpsQueryResult.meta);
    }
  }, [followUpsQueryResult, setPaginationMeta]);

  // Compute metrics
  const resolvedCount = useMemo(
    () => followUps.filter((f: FollowUp) => f.status === "Completed" || String(f.status) === "Resolved").length,
    [followUps]
  );
  const pendingCount = useMemo(
    () => followUps.filter((f: FollowUp) => f.status === "Pending" || !f.status).length,
    [followUps]
  );

  const handleDelete = (id: number, studentName: string) => {
    setFollowUpToDelete(id);
    showAlert({
      title: "Konfirmasi Hapus Catatan Pembinaan",
      message: `Apakah Anda yakin ingin menghapus catatan pembinaan untuk "${studentName || "Siswa"}"? Tindakan ini permanen.`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteFollowUpMutation.mutateAsync(id);
          if (selectedFollowUp?.id === id) setSelectedFollowUp(null);
        } catch (err: unknown) {
          console.error("Gagal menghapus catatan pembinaan:", err);
        } finally {
          closeAlert();
          setFollowUpToDelete(null);
        }
      },
    });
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
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteFollowUpMutation.isPending}
        />
        <PageHeader
          title="Catatan Pembinaan (Tindak Lanjut)"
          subtitle="Kelola rekam medis bimbingan, catatan kasus, rekomendasi evaluasi, dan pendampingan siswa PKL."
          icon={MessageSquareWarning}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                onClick={() => router.push("/dashboard/follow-ups/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Tambah Catatan Bimbingan
              </Button>
            </PermissionGate>
          }
        />

        {/* Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Catatan Bimbingan" value={total} icon={MessageSquareWarning} />
          <StatCard title="Status Terselesaikan" value={resolvedCount} icon={CheckCircle2} />
          <StatCard title="Menunggu Tindak Lanjut" value={pendingCount} icon={AlertCircle} />
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SearchInput
              placeholder="Cari siswa atau perihal pembinaan..."
              value={search}
              onChange={setSearch}
            />
            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              options={[
                { value: "", label: "Semua Kategori Pembinaan" },
                { value: "Coaching", label: "Pembinaan / Konseling" },
                { value: "Recommendation", label: "Rekomendasi Solusi" },
                { value: "Evaluation", label: "Evaluasi Lapangan" },
                { value: "Note", label: "Catatan Biasa" },
              ]}
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "", label: "Semua Status Pembinaan" },
                { value: "Pending", label: "Menunggu Follow-up" },
                { value: "In_Progress", label: "Dalam Proses" },
                { value: "Completed", label: "Selesai / Tuntas" },
              ]}
            />
          </div>
        </div>

        {/* Table View */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <FollowUpsTableComponent
            followUps={followUps}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onDetail={(f) => setSelectedFollowUp(f)}
            onEdit={(f) => router.push(`/dashboard/follow-ups/${f.id}/edit`)}
            onDelete={(id, studentName) => handleDelete(id, studentName)}
          />
          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={followUps.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        {/* Detail Modal */}
        <Modal
          isOpen={!!selectedFollowUp}
          onClose={() => setSelectedFollowUp(null)}
          title="Detail Catatan Pembinaan Siswa"
        >
          {selectedFollowUp && (
            <div className="space-y-4 text-sm text-zinc-800">
              <div className="border-b border-zinc-100 pb-3">
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nama Siswa / Pembimbing</span>
                <h3 className="text-base font-bold text-zinc-950 mt-0.5">{selectedFollowUp.student?.full_name || "Siswa PKL"}</h3>
                <span className="text-xs text-zinc-500 font-mono">
                  Oleh: {selectedFollowUp.supervisor?.full_name || "Guru Pembimbing"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Kategori</span>
                  <Badge variant="neutral" className="mt-1 font-semibold">
                    {categoryLabels[selectedFollowUp.category] || selectedFollowUp.category}
                  </Badge>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Pembinaan</span>
                  <Badge
                    variant={
                      selectedFollowUp.status === "Completed"
                        ? "success"
                        : selectedFollowUp.status === "In_Progress"
                        ? "warning"
                        : "danger"
                    }
                    className="mt-1 font-semibold"
                  >
                    {selectedFollowUp.status === "Completed" ? "Selesai" : selectedFollowUp.status === "In_Progress" ? "Dalam Proses" : "Menunggu"}
                  </Badge>
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-3">
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Catatan Kasus / Evaluasi</span>
                <p className="mt-1 p-3 bg-zinc-50 rounded border border-zinc-200 text-sm whitespace-pre-line leading-relaxed">
                  {selectedFollowUp.content || selectedFollowUp.notes || "Tidak ada catatan terlampir."}
                </p>
              </div>

              {selectedFollowUp.follow_up_plan && (
                <div className="border-t border-zinc-100 pt-3">
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Rencana Tindak Lanjut / Solusi</span>
                  <p className="mt-1 p-3 bg-blue-50/50 rounded border border-blue-100 text-sm text-blue-900 whitespace-pre-line leading-relaxed font-medium">
                    {selectedFollowUp.follow_up_plan}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-zinc-100 flex justify-end">
                <Button variant="outline" onClick={() => setSelectedFollowUp(null)}>
                  Tutup
                </Button>
              </div>
            </div>
          )}
        </Modal>


      </div>
    </PermissionGate>
  );
}
