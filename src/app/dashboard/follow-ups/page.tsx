"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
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
import { toast } from "@/lib/toast";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";

import { systemService } from "@/services";
import { Plus, MessageSquareWarning, CheckCircle2, AlertCircle } from "lucide-react";
import { FollowUp, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { getErrorMessage } from "@/lib/utils";
import { usePagination, useDebounce, useModalState } from "@/hooks";

import { FollowUpsTableComponent } from "./_components/FollowUpsTableComponent";

const categoryLabels: Record<string, string> = {
  Recommendation: "Rekomendasi",
  Coaching: "Pembinaan",
  Note: "Catatan",
  Evaluation: "Evaluasi",
};

export default function FollowUpsPage() {
  const { isLoading: authLoading, hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan (Tindak Lanjut)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("follow-ups:read");
  const canCreate = hasPermission("follow-ups:create");
  const canUpdate = hasPermission("follow-ups:update");
  const canDelete = hasPermission("follow-ups:delete");

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { selectedData: selectedFollowUp, setSelectedData: setSelectedFollowUp } = useModalState<FollowUp>();

  const [followUpsRes, setFollowUpsRes] = useState<{ data: FollowUp[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter, setPage]);

  const fetchFollowUps = useCallback(async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await systemService.getFollowUps(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setFollowUpsRes({ data: fetchedData, pagination: meta });
      setPaginationMeta(meta);
    } catch (err) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, canRead, page, perPage, debouncedSearch, categoryFilter, statusFilter, setPaginationMeta]);

  useEffect(() => {
    fetchFollowUps();
  }, [fetchFollowUps]);

  const followUps: FollowUp[] = useMemo(() => followUpsRes.data || [], [followUpsRes]);
  const pagination = useMemo(() => followUpsRes.pagination, [followUpsRes]);

  // Compute metrics
  const resolvedCount = useMemo(
    () => followUps.filter((f) => f.status === "Completed" || (f.status as string) === "Resolved").length,
    [followUps]
  );
  const pendingCount = useMemo(
    () => followUps.filter((f) => f.status === "Pending" || !f.status).length,
    [followUps]
  );

  const handleDelete = (id: number, studentName: string) => {
    showAlert({
      title: "Konfirmasi Hapus Catatan Pembinaan",
      message: `Apakah Anda yakin ingin menghapus catatan pembinaan untuk "${studentName || "Siswa"}"? Tindakan ini permanen.`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await systemService.deleteFollowUp(id);
          toast.success("Catatan pembinaan berhasil dihapus.");
          if (selectedFollowUp?.id === id) setSelectedFollowUp(null);
          fetchFollowUps();
        } catch (err: unknown) {
          toast.error(getErrorMessage(err));
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
          closeAlert();
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead}>
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={alertConfig.onConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.variant === "danger" ? "error" : "info"}
          showCancel={alertConfig.showCancel}
        />

        {/* Page Header */}
        <PageHeader
          title="Catatan Pembinaan (Tindak Lanjut)"
          subtitle="Kelola catatan pembinaan, rekomendasi intervensi, dan evaluasi pasca kendala siswa PKL."
          icon={MessageSquareWarning}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                onClick={() => router.push("/dashboard/follow-ups/create")}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Plus size={18} />
                Buat Catatan Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* StatCards Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Catatan Pembinaan"
            value={pagination.total}
            icon={MessageSquareWarning}
          />
          <StatCard
            title="Selesai / Ditindaklanjuti"
            value={resolvedCount}
            icon={CheckCircle2}
          />
          <StatCard
            title="Perlu Penanganan"
            value={pendingCount}
            icon={AlertCircle}
          />
        </div>

        {/* Search & Filter Bar */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="w-full md:w-80">
            <SearchInput
              placeholder="Cari nama siswa, NIS, atau catatan..."
              value={search}
              onChange={(val) => setSearch(val)}
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            <div className="w-full sm:w-48">
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Kategori" },
                  { value: "Coaching", label: "Pembinaan" },
                  { value: "Recommendation", label: "Rekomendasi" },
                  { value: "Note", label: "Catatan" },
                  { value: "Evaluation", label: "Evaluasi" },
                ]}
              />
            </div>
            <div className="w-full sm:w-48">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "Pending", label: "Perlu Penanganan" },
                  { value: "Completed", label: "Selesai" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Modular Table & Pagination */}
        <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
          <FollowUpsTableComponent
            followUps={followUps}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(item) => router.push(`/dashboard/follow-ups/${item.id}`)}
            onDelete={handleDelete}
            onDetail={(item) => setSelectedFollowUp(item)}
          />

          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={followUps.length}
            onPageChange={(p) => setPage(p)}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        {/* Detail Modal */}
        {selectedFollowUp && (
          <Modal
            isOpen={Boolean(selectedFollowUp)}
            onClose={() => setSelectedFollowUp(null)}
            title="Detail Catatan Pembinaan & Tindak Lanjut"
            size="lg"
          >
            <div className="space-y-5 pt-1">
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-zinc-900">
                    {selectedFollowUp.student_name || "Siswa PKL"}
                  </h4>
                  <p className="text-xs text-zinc-500 font-mono">
                    Kategori: {categoryLabels[selectedFollowUp.category || ""] || selectedFollowUp.category || "Pembinaan"}
                  </p>
                </div>
                <Badge
                  variant={
                    selectedFollowUp.status === "Completed"
                      ? "success"
                      : "warning"
                  }
                >
                  {selectedFollowUp.status === "Completed"
                    ? "Selesai"
                    : "Perlu Penanganan"}
                </Badge>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider block">
                  Rincian Catatan / Intervensi:
                </label>
                <div className="p-4 bg-zinc-50 rounded-lg border border-zinc-200 text-sm text-zinc-800 whitespace-pre-line leading-relaxed">
                  {selectedFollowUp.content || (selectedFollowUp as unknown as Record<string, string>).notes || "Tidak ada catatan tambahan."}
                </div>
              </div>

              <div className="flex items-center justify-end pt-4 border-t border-zinc-100 gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedFollowUp(null)}>
                  Tutup
                </Button>
                <PermissionGate canAccess={canUpdate}>
                  <Button
                    variant="solid"
                    size="sm"
                    onClick={() => {
                      setSelectedFollowUp(null);
                      router.push(`/dashboard/follow-ups/${selectedFollowUp.id}/edit`);
                    }}
                    className="cursor-pointer"
                  >
                    Edit Catatan
                  </Button>
                </PermissionGate>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </PermissionGate>
  );
}
