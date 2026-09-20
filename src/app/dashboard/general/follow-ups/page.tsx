"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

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

import { Plus, MessageSquareWarning, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { AxiosError } from "axios";
import { FollowUp, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useModalState } from "@/hooks";
import { useFollowUpsQuery, useFollowUpDetailQuery } from '@/hooks/queries/school/followUpsQueries';
import { useDeleteFollowUpMutation } from '@/hooks/mutations/school/followUpsMutations';
import { usePlacementDetailQuery } from '@/hooks/queries/school/placementsQueries';

import { FollowUpsTableComponent } from "./_components/FollowUpsTableComponent";

const categoryLabels: Record<string, string> = {
  Recommendation: "Rekomendasi",
  Coaching: "Pembinaan",
  Note: "Catatan",
  Evaluation: "Evaluasi",
};

export default function FollowUpsPage() {
  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({
    academic_year_id: effectiveYearId || undefined,
    per_page: 50,
  });

  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const handleYearChange = (newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const canRead = hasPermission("follow-ups:read");
  const canCreate = hasPermission("follow-ups:create");
  const canUpdate = hasPermission("follow-ups:update");
  const canDelete = hasPermission("follow-ups:delete");

  const { currentPage: page, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { selectedData: selectedFollowUpId, setSelectedData: setSelectedFollowUpId } = useModalState<number>();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter, effectivePeriodId, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (categoryFilter) p.category = categoryFilter;
    if (statusFilter) p.status = statusFilter;
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, debouncedSearch, categoryFilter, statusFilter, effectivePeriodId]);

  const { data: followUpsQueryResult, isLoading, error } = useFollowUpsQuery(queryParams, canRead);
  const deleteFollowUpMutation = useDeleteFollowUpMutation();

  const { data: selectedFollowUp, isLoading: isLoadingDetail } = useFollowUpDetailQuery(
    selectedFollowUpId,
    Boolean(selectedFollowUpId && canRead)
  );

  const { data: placementDetail, isLoading: isLoadingPlacement } = usePlacementDetailQuery(
    selectedFollowUp?.internship_placement_id || null,
    Boolean(selectedFollowUp?.internship_placement_id && canRead)
  );

  const followUps = useMemo(() => followUpsQueryResult?.data || [], [followUpsQueryResult]);

  useEffect(() => {
    if (followUpsQueryResult?.meta) {
      setPaginationMeta(followUpsQueryResult.meta);
    }
  }, [followUpsQueryResult, setPaginationMeta]);

  const resolvedCount = useMemo(
    () => followUps.filter((f: FollowUp) => f.status === "Completed").length,
    [followUps]
  );
  const pendingCount = useMemo(
    () => followUps.filter((f: FollowUp) => f.status === "Pending").length,
    [followUps]
  );

  const handleDelete = (id: number, studentName: string) => {

    showAlert({
      title: "Konfirmasi Hapus Catatan Pembinaan",
      message: `Apakah Anda yakin ingin menghapus catatan pembinaan untuk "${studentName}"? Tindakan ini permanen.`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteFollowUpMutation.mutateAsync(id);
          if (selectedFollowUp?.id === id) setSelectedFollowUpId(null);
        } finally {
          closeAlert();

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
                onClick={() => router.push("/dashboard/general/follow-ups/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Tambah Catatan Bimbingan
              </Button>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Catatan Bimbingan" value={total} icon={MessageSquareWarning} />
          <StatCard title="Status Terselesaikan" value={resolvedCount} icon={CheckCircle2} />
          <StatCard title="Menunggu Tindak Lanjut" value={pendingCount} icon={AlertCircle} />
        </div>

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 pb-3">
            <div className="w-full">
              <Select
                value={effectiveYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                options={yearOptions}
                disabled={isLoadingYears}
              />
            </div>
            <div className="w-full">
              <Select
                value={effectivePeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                options={periodOptions}
                disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
                { value: "Completed", label: "Selesai / Tuntas" },
              ]}
            />
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <FollowUpsTableComponent
            followUps={followUps}
            isLoading={isLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onDetail={(f) => setSelectedFollowUpId(f.id)}
            onEdit={(f) => router.push(`/dashboard/general/follow-ups/${f.id}/edit`)}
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

        <Modal
          isOpen={Boolean(selectedFollowUpId)}
          onClose={() => setSelectedFollowUpId(null)}
          title="Detail Catatan Pembinaan Siswa"
        >
          {isLoadingDetail ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="animate-spin text-text-muted" />
            </div>
          ) : selectedFollowUp ? (
            <div className="space-y-4 text-sm text-navy">
              <div className="border-b border-border pb-3">
                <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Nama Siswa / Pembimbing</span>
                <h3 className="text-base font-bold text-navy mt-0.5">{selectedFollowUp.student_name}</h3>
                <span className="text-xs text-text-muted font-mono">
                  Oleh: {selectedFollowUp.creator_name}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Kategori</span>
                  <Badge variant="neutral" className="mt-1 font-semibold">
                    {categoryLabels[selectedFollowUp.category] || selectedFollowUp.category}
                  </Badge>
                </div>
                <div>
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Status Pembinaan</span>
                  <Badge
                    variant={
                      selectedFollowUp.status === "Completed"
                        ? "success"
                        : "danger"
                    }
                    className="mt-1 font-semibold"
                  >
                    {selectedFollowUp.status === "Completed" ? "Selesai" : "Menunggu"}
                  </Badge>
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Catatan Kasus / Evaluasi</span>
                <p className="mt-1 p-3 bg-bg rounded border border-border text-sm whitespace-pre-line leading-relaxed text-navy">
                  {selectedFollowUp.content}
                </p>
              </div>

              {isLoadingPlacement ? (
                <div className="border-t border-border pt-3 flex items-center gap-2 text-sm text-text-muted">
                  <Loader2 size={14} className="animate-spin text-text-muted" />
                  Memuat data periode PKL...
                </div>
              ) : placementDetail ? (
                <div className="border-t border-border pt-3">
                  <span className="block text-xs font-bold text-text-muted uppercase tracking-wider">Periode Penempatan PKL</span>
                  <p className="mt-1 text-sm font-medium text-navy">
                    {placementDetail.start_date || "?"} s.d. {placementDetail.actual_end_date || placementDetail.end_date || "?"}
                  </p>
                </div>
              ) : null}

              <div className="pt-4 border-t border-border flex justify-end">
                <Button variant="outline" onClick={() => setSelectedFollowUpId(null)}>
                  Tutup
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-text-muted">
              Data catatan pembinaan tidak ditemukan.
            </div>
          )}
        </Modal>


      </div>
    </PermissionGate>
  );
}
