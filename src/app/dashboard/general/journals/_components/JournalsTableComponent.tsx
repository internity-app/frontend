"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TablePagination,
} from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useDailyReportsQuery } from '@/hooks/queries/school/reportsQueries';
import { useDeleteDailyReportMutation } from '@/hooks/mutations/school/reportsMutations';
import { useValidateDailyReportMutation } from '@/hooks/mutations/school/reportsMutations';
import { usePagination, useAlertModal, useDebounce } from "@/hooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { DailyReport, QueryParams } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { formatDate } from "@/lib/utils";
import { JournalValidationFormData } from "@/schemas/student/journalSchema";
import { JournalVerifyModal } from "./JournalVerifyModal";

import { Eye, Edit2, Trash2, CheckSquare, Info } from "lucide-react";

export default function JournalsTableComponent() {
  const router = useRouter();
  const { hasPermission, hasRoleType } = useAuthStore();

  const isStudent = hasRoleType("student");
  const isGuardian = hasRoleType("guardian");
  const canValidate = hasPermission("validate-daily-reports:approve");

  const {
    currentPage,
    perPage,
    total,
    lastPage,
    setPerPage,
    setPaginationMeta,
    goToPage,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Academic year & period state (for school, company, admin)
  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const debouncedSearch = useDebounce(search, 400);

  // Date & status filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const shouldFetchAcademic = !isStudent && !isGuardian;

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery(
    { per_page: 50 },
    shouldFetchAcademic
  );
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery(
    {
      academic_year_id: effectiveYearId || undefined,
      per_page: 50,
    },
    shouldFetchAcademic && Boolean(effectiveYearId)
  );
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
    goToPage(1);
  };

  const handlePeriodChange = (newPeriodId: string) => {
    setSelectedPeriodId(newPeriodId);
    goToPage(1);
  };

  const handleResetFilters = () => {
    setSelectedYearId("");
    setSelectedPeriodId("");
    setSearch("");
    setStartDate("");
    setEndDate("");
    setStatusFilter("");
    goToPage(1);
  };

  // Reset page on search or date filter changes
  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, startDate, endDate, statusFilter, goToPage]);

  // Query params builder
  const queryParams = useMemo<QueryParams>(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
      search: debouncedSearch || undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      status: statusFilter || undefined,
    };

    if (shouldFetchAcademic && effectivePeriodId) {
      p.internship_period_id = effectivePeriodId;
    }

    return p;
  }, [
    currentPage,
    perPage,
    debouncedSearch,
    startDate,
    endDate,
    statusFilter,
    shouldFetchAcademic,
    effectivePeriodId,
  ]);

  const { data: response, isLoading, isError, error } = useDailyReportsQuery(queryParams);

  useEffect(() => {
    if (response?.meta) {
      setPaginationMeta(response.meta);
    }
  }, [response, setPaginationMeta]);

  const journals = useMemo(() => response?.data || [], [response?.data]);

  // Delete mutation & modal
  const deleteMutation = useDeleteDailyReportMutation();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const handleDelete = (journal: DailyReport) => {
    showAlert({
      title: "Hapus Jurnal Harian",
      message: `Apakah Anda yakin ingin menghapus catatan jurnal tanggal ${formatDate(journal.report_date)}? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus",
      showCancel: true,
      onConfirm: () => {
        deleteMutation.mutate(journal.id, {
          onSuccess: () => closeAlert(),
        });
      },
    });
  };

  // Verification modal state
  const [selectedJournalToVerify, setSelectedJournalToVerify] = useState<DailyReport | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const validateMutation = useValidateDailyReportMutation();

  const handleOpenVerifyModal = (journal: DailyReport) => {
    setSelectedJournalToVerify(journal);
    setIsVerifyModalOpen(true);
  };

  const handleCloseVerifyModal = () => {
    setSelectedJournalToVerify(null);
    setIsVerifyModalOpen(false);
  };

  const handleVerifySubmit = (formData: JournalValidationFormData) => {
    if (!selectedJournalToVerify) return;
    validateMutation.mutate(
      { id: selectedJournalToVerify.id, data: formData },
      {
        onSuccess: () => {
          handleCloseVerifyModal();
        },
      }
    );
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "Approved":
        return <Badge variant="success">Disetujui</Badge>;
      case "Revision":
        return <Badge variant="warning">Revisi</Badge>;
      case "Rejected":
        return <Badge variant="danger">Ditolak</Badge>;
      case "Submitted":
      case "Pending":
        return <Badge variant="warning">Menunggu</Badge>;
      case "Draft":
        return <Badge variant="neutral">Draft</Badge>;
      default:
        return <Badge variant="neutral">{status || "-"}</Badge>;
    }
  };

  const statusOptions = [
    { value: "", label: "Semua Status" },
    { value: "Draft", label: "Draft" },
    { value: "Submitted", label: "Menunggu Validasi" },
    { value: "Approved", label: "Disetujui" },
    { value: "Revision", label: "Perlu Revisi" },
    { value: "Rejected", label: "Ditolak" },
  ];

  return (
    <div className="space-y-4">
      {/* Filter Card */}
      <FilterContainer
        hasActiveFilters={Boolean(search || startDate || endDate || statusFilter || selectedYearId || selectedPeriodId)}
        onReset={handleResetFilters}
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Keyword Search */}
          <div className="flex-1 min-w-50">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={
                isStudent
                  ? "Cari kegiatan, materi, atau alat..."
                  : "Cari siswa, NIS, atau deskripsi aktivitas..."
              }
            />
          </div>

          {/* Academic Filters for school/company/admin */}
          {shouldFetchAcademic && (
            <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
              <div className="w-full sm:w-44">
                <Select
                  value={effectiveYearId}
                  onChange={(e) => handleYearChange(e.target.value)}
                  disabled={isLoadingYears}
                  options={[
                    { value: "", label: "Pilih Tahun Ajaran" },
                    ...years.map((y) => ({
                      value: String(y.id),
                      label: `${y.name}${y.is_active ? " (Aktif)" : ""}`,
                    })),
                  ]}
                />
              </div>

              <div className="w-full sm:w-44">
                <Select
                  value={effectivePeriodId}
                  onChange={(e) => handlePeriodChange(e.target.value)}
                  disabled={isLoadingPeriods || !effectiveYearId}
                  options={[
                    { value: "", label: "Pilih Periode" },
                    ...periods.map((p) => ({
                      value: String(p.id),
                      label: `${p.name}${p.is_active ? " (Aktif)" : ""}`,
                    })),
                  ]}
                />
              </div>
            </div>
          )}
        </div>

        {/* Date & Status filters */}
        <div className="grid grid-cols-2 md:flex md:flex-wrap md:items-center gap-3">
          <div className="col-span-1 flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
            <span className="text-xs font-semibold text-slate-500">Dari:</span>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full md:w-38 text-xs py-1.5"
            />
          </div>

          <div className="col-span-1 flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
            <span className="text-xs font-semibold text-slate-500">Sampai:</span>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full md:w-38 text-xs py-1.5"
            />
          </div>

          <div className="col-span-2 md:col-span-1 w-full md:w-44">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={statusOptions}
            />
          </div>
        </div>
      </FilterContainer>

      {/* Table Card */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-xs overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">No</TableHead>
              {!isStudent && <TableHead className="min-w-45">Siswa</TableHead>}
              <TableHead className="w-28 whitespace-nowrap">Tanggal</TableHead>
              <TableHead className="w-28 whitespace-nowrap">Waktu</TableHead>
              <TableHead className="min-w-60">Aktivitas / Kegiatan</TableHead>
              <TableHead className="w-36">Alat / Tools</TableHead>
              <TableHead className="w-28 text-center">Status</TableHead>
              <TableHead className="w-28 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={!isStudent ? 8 : 7} className="py-16 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-teal-internity border-t-transparent"></div>
                    <span className="text-sm font-semibold text-slate-500">Memuat data jurnal harian...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={!isStudent ? 8 : 7} className="py-12 text-center text-red-600 text-sm font-medium">
                  {error?.message || "Gagal memuat data jurnal harian."}
                </TableCell>
              </TableRow>
            ) : journals.length === 0 ? (
              <TableRow>
                <TableCell colSpan={!isStudent ? 8 : 7} className="py-16 text-center text-slate-500 italic">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Info size={32} className="text-slate-500 opacity-40" />
                    <span className="text-sm">Tidak ada data jurnal harian yang sesuai dengan kriteria filter.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              journals.map((journal, index) => {
                const rowNumber = index + 1 + (currentPage - 1) * perPage;
                const canEdit = isStudent && (journal.report_status === "Draft" || journal.report_status === "Revision");
                const canDelete = isStudent && (journal.report_status === "Draft" || journal.report_status === "Revision");
                const canVerifyItem = canValidate && journal.report_status !== "Approved";

                return (
                  <TableRow key={journal.id} className="hover:bg-slate-50/40 transition-colors">
                    <TableCell className="text-center font-mono text-xs text-slate-500">
                      {rowNumber}
                    </TableCell>

                    {!isStudent && (
                      <TableCell>
                        <div className="min-w-0">
                          <span className="font-bold text-navy-internity block text-sm truncate max-w-55">
                            {journal.student_name}
                          </span>
                          <span className="text-xs text-slate-500 block font-mono">
                            NIS: {journal.nis}
                          </span>
                          <span className="text-xs text-slate-500 block font-mono">
                            Kelas: {journal.class_name}
                          </span>
                          <span className="text-xs text-slate-500 block font-mono">
                            Jurusan: {journal.major_name}
                          </span>
                        </div>
                      </TableCell>
                    )}

                    <TableCell className="text-xs font-mono text-navy-internity whitespace-nowrap">
                      {formatDate(journal.report_date)}
                    </TableCell>

                    <TableCell className="text-xs font-mono text-slate-500 whitespace-nowrap">
                      {journal.start_time && journal.end_time
                        ? `${journal.start_time} - ${journal.end_time}`
                        : journal.start_time || "-"}
                    </TableCell>

                    <TableCell className="text-xs text-navy-internity max-w-xs">
                      <p className="line-clamp-2 leading-relaxed" title={journal.work_description}>
                        {journal.work_description}
                      </p>
                    </TableCell>

                    <TableCell className="text-xs text-slate-500 font-mono max-w-35 truncate" title={journal.tools || "-"}>
                      {journal.tools || "-"}
                    </TableCell>

                    <TableCell className="text-center whitespace-nowrap">
                      {getStatusBadge(journal.report_status)}
                    </TableCell>

                    <TableCell className="text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => router.push(`/dashboard/general/journals/${journal.id}`)}
                          title="Lihat Detail Jurnal"
                          className="cursor-pointer"
                        >
                          <Eye size={14} className="text-blue-700" />
                        </Button>

                        {canEdit && (
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => router.push(`/dashboard/general/journals/${journal.id}/edit`)}
                            title="Edit Jurnal"
                            className="cursor-pointer"
                          >
                            <Edit2 size={13} className="text-amber-500" />
                          </Button>
                        )}

                        {canDelete && (
                          <Button
                            variant="danger"
                            size="icon-sm"
                            onClick={() => handleDelete(journal)}
                            title="Hapus Jurnal"
                            className="cursor-pointer"
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}

                        {canVerifyItem && (
                          <PermissionGate canAccess={canValidate}>
                            <Button
                              variant="teal-internity"
                              size="sm"
                              onClick={() => handleOpenVerifyModal(journal)}
                              className="flex items-center gap-1 text-xs cursor-pointer"
                            >
                              <CheckSquare size={13} />
                              Validasi
                            </Button>
                          </PermissionGate>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {!isLoading && journals.length > 0 && (
          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={journals.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        )}
      </div>

      {/* Verification Modal */}
      <JournalVerifyModal
        isOpen={isVerifyModalOpen}
        onClose={handleCloseVerifyModal}
        onSubmit={handleVerifySubmit}
        selectedJournal={selectedJournalToVerify}
        isPending={validateMutation.isPending}
      />

      {/* Delete Confirmation Alert Modal */}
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
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
