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
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import PermissionGate from "@/components/auth/PermissionGate";
import Image from "next/image";

import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useLeavesQuery } from "@/hooks/queries/student/leavesQueries";
import { useVerifyLeaveMutation, useDeleteLeaveMutation } from "@/hooks/mutations/student/leavesMutations";
import { usePagination, useAlertModal, useDebounce } from "@/hooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { Leave, QueryParams, VerificationStatus } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { getStorageUrl, formatDate } from "@/lib/utils";

import { Eye, Edit2, Trash2, Check, X, FileText, Loader2 } from "lucide-react";

const LEAVE_TYPE_LABELS: Record<string, string> = {
  Sick: "Sakit",
  Permission: "Izin",
  Emergency: "Keperluan Mendesak",
  HalfDay: "Setengah Hari",
  LateArrival: "Datang Terlambat",
  EarlyLeave: "Pulang Cepat",
  Compensation: "Kompensasi",
  Dispensation: "Dispensasi",
};

export default function LeavesTableComponent() {
  const router = useRouter();
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const { hasPermission, hasRoleType, hasRole } = useAuthStore();

  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);
  const isStudent = hasRoleType("student");
  const isCompany = hasRoleType("company");
  const isSchool = hasRoleType("school") || isSuperAdmin;
  const canApprove = hasPermission("leaves:approve") || isSuperAdmin;
  const canUpdate = hasPermission("leaves:update") || isStudent;
  const canDelete = hasPermission("leaves:delete") || isStudent;

  const {
    currentPage,
    perPage,
    total,
    lastPage,
    setPerPage,
    setPaginationMeta,
    goToPage,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Academic year & period state (for school/company/admin)
  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const debouncedSearch = useDebounce(search, 400);

  // Date filters (for student & guardian)
  const [startDateFilter, setStartDateFilter] = useState<string>("");
  const [endDateFilter, setEndDateFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery(
    { per_page: 50 },
    !isStudent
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
    !isStudent && Boolean(effectiveYearId)
  );
  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const queryParams = useMemo(() => {
    const params: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };

    if (debouncedSearch.trim()) {
      params.search = debouncedSearch.trim();
    }

    if (!isStudent && effectivePeriodId) {
      params.internship_period_id = effectivePeriodId;
    }

    if (startDateFilter) {
      params.start_date = startDateFilter;
    }
    if (endDateFilter) {
      params.end_date = endDateFilter;
    }
    if (statusFilter) {
      params.school_approval_status = statusFilter;
      params.company_approval_status = statusFilter;
    }

    return params;
  }, [
    currentPage,
    perPage,
    debouncedSearch,
    isStudent,
    effectivePeriodId,
    startDateFilter,
    endDateFilter,
    statusFilter,
  ]);

  const { data, isLoading, error } = useLeavesQuery(queryParams);
  const leaves = useMemo(() => data?.data || [], [data?.data]);

  useEffect(() => {
    if (data?.meta) {
      setPaginationMeta(data.meta);
    }
  }, [data, setPaginationMeta]);

  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, effectivePeriodId, startDateFilter, endDateFilter, statusFilter, goToPage]);

  // Mutations
  const verifyMutation = useVerifyLeaveMutation();
  const deleteMutation = useDeleteLeaveMutation();

  // Alert Modal state
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
  const [verifyAction, setVerifyAction] = useState<"Approved" | "Rejected" | null>(null);
  const [confirmType, setConfirmType] = useState<"verify" | "delete" | null>(null);

  const handleVerifyClick = (leave: Leave, action: "Approved" | "Rejected") => {
    setSelectedLeave(leave);
    setVerifyAction(action);
    setConfirmType("verify");
    showAlert({
      title: action === "Approved" ? "Setujui Pengajuan Izin" : "Tolak Pengajuan Izin",
      message: `Apakah Anda yakin ingin ${
        action === "Approved" ? "menyetujui" : "menolak"
      } pengajuan izin untuk siswa ini?`,
      variant: action === "Approved" ? "success" : "danger",
      confirmText: action === "Approved" ? "Setujui" : "Tolak",
      showCancel: true,
    });
  };

  const handleDeleteClick = (leave: Leave) => {
    setSelectedLeave(leave);
    setConfirmType("delete");
    showAlert({
      title: "Batalkan Pengajuan Izin",
      message: `Apakah Anda yakin ingin membatalkan pengajuan ${
        leave.leave_type === "Sick" ? "sakit" : "izin"
      } ini? Pengajuan yang dibatalkan tidak dapat dikembalikan.`,
      variant: "danger",
      confirmText: "Ya, Batalkan",
      showCancel: true,
    });
  };

  const handleConfirmAction = () => {
    if (!selectedLeave) return;

    if (confirmType === "verify" && verifyAction) {
      verifyMutation.mutate(
        { id: selectedLeave.id, payload: { status: verifyAction } },
        {
          onSuccess: () => {
            closeAlert();
            setSelectedLeave(null);
            setVerifyAction(null);
            setConfirmType(null);
          },
        }
      );
    } else if (confirmType === "delete") {
      deleteMutation.mutate(selectedLeave.id, {
        onSuccess: () => {
          closeAlert();
          setSelectedLeave(null);
          setConfirmType(null);
        },
      });
    }
  };

  const getStatusBadgeVariant = (status: VerificationStatus) => {
    switch (status) {
      case "Approved":
        return "success";
      case "Rejected":
        return "danger";
      default:
        return "warning";
    }
  };

  const getStatusText = (status: VerificationStatus) => {
    switch (status) {
      case "Approved":
        return "Disetujui";
      case "Rejected":
        return "Ditolak";
      default:
        return "Menunggu";
    }
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Semua Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Semua Periode PKL" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  return (
    <div className="space-y-4">
      {/* Filter Section */}
      <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
        {!isStudent ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select
              value={effectiveYearId}
              onChange={(e) => {
                setSelectedYearId(e.target.value);
                setSelectedPeriodId("");
              }}
              options={yearOptions}
              disabled={isLoadingYears}
            />
            <Select
              value={effectivePeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              options={periodOptions}
              disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
            />
            <SearchInput
              placeholder="Cari nama siswa atau alasan..."
              value={search}
              onChange={setSearch}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-text-muted whitespace-nowrap">Dari:</span>
              <input
                type="date"
                value={startDateFilter}
                onChange={(e) => setStartDateFilter(e.target.value)}
                className="w-full text-xs rounded border border-border p-2 bg-white text-navy focus:outline-none focus:border-teal"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-text-muted whitespace-nowrap">Sampai:</span>
              <input
                type="date"
                value={endDateFilter}
                onChange={(e) => setEndDateFilter(e.target.value)}
                className="w-full text-xs rounded border border-border p-2 bg-white text-navy focus:outline-none focus:border-teal"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Pending", label: "Menunggu" },
                { value: "Approved", label: "Disetujui" },
                { value: "Rejected", label: "Ditolak" },
              ]}
            />
          </div>
        )}
      </div>

      {/* Table Section */}
      <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="w-auto">
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                {!isStudent && <TableHead className="w-auto">Siswa</TableHead>}
                <TableHead className="w-auto">Rentang Tanggal</TableHead>
                <TableHead className="w-auto">Tipe</TableHead>
                <TableHead className="w-auto">Alasan</TableHead>
                <TableHead className="w-auto">Bukti</TableHead>
                <TableHead className="w-auto">Status Sekolah</TableHead>
                <TableHead className="w-auto">Status Industri</TableHead>
                <TableHead className="text-right w-auto">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={!isStudent ? 9 : 8}
                    className="h-32 text-center text-text-muted"
                  >
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-teal mb-2" />
                    <span className="text-xs">Memuat data perizinan...</span>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={!isStudent ? 9 : 8}
                    className="text-center py-8 text-danger text-xs font-medium"
                  >
                    {error.response?.data?.message || error.message || "Gagal memuat data izin."}
                  </TableCell>
                </TableRow>
              ) : leaves.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={!isStudent ? 9 : 8}
                    className="h-32 text-center text-text-muted text-xs"
                  >
                    Belum ada data pengajuan izin atau sakit.
                  </TableCell>
                </TableRow>
              ) : (
                leaves.map((leave: Leave, idx: number) => {
                  const canSchoolApproveHere =
                    canApprove &&
                    (isSchool || isSuperAdmin) &&
                    leave.school_approval_status === "Pending";
                  const canCompanyApproveHere =
                    canApprove &&
                    (isCompany || isSuperAdmin) &&
                    leave.company_approval_status === "Pending";

                  const isPendingBoth =
                    leave.school_approval_status === "Pending" &&
                    leave.company_approval_status === "Pending";

                  const canEditHere = canUpdate && isPendingBoth;
                  const canDeleteHere = canDelete && isPendingBoth;

                  return (
                    <TableRow key={leave.id}>
                      <TableCell className="text-center font-mono text-xs text-text-muted">
                        {(currentPage - 1) * perPage + idx + 1}
                      </TableCell>

                      {!isStudent && (
                        <TableCell>
                          <div className="font-semibold text-navy">
                            {leave.internship_placement?.student?.full_name ||
                              leave.student_name ||
                              "-"}
                          </div>
                          <div className="text-xs text-text-muted font-mono">
                            NIS: {leave.internship_placement?.student?.student_number || "-"}
                          </div>
                          <div className="text-xs text-text-muted font-mono">
                            Kelas: {leave.internship_placement?.student?.class?.name}
                          </div>
                          <div className="text-xs text-text-muted font-mono">
                            Jurusan: {leave.internship_placement?.student?.class?.major?.name}
                          </div>
                        </TableCell>
                      )}

                      <TableCell>
                        <div className="text-xs font-mono text-navy font-medium">
                          {leave.start_date === leave.end_date
                            ? formatDate(leave.start_date)
                            : `${formatDate(leave.start_date)} - ${formatDate(leave.end_date)}`}
                        </div>
                        {leave.start_time && leave.end_time ? (
                          <div className="text-xs font-mono text-text-muted">
                            {leave.start_time.slice(0, 5)} s/d {leave.end_time.slice(0, 5)}
                          </div>
                        ) : null}
                      </TableCell>

                      <TableCell>
                        <span className="text-xs font-medium text-navy">
                          {LEAVE_TYPE_LABELS[leave.leave_type] || leave.leave_type}
                        </span>
                      </TableCell>

                      <TableCell>
                        <p
                          className="text-xs max-w-48 truncate text-navy"
                          title={leave.reason}
                        >
                          {leave.reason}
                        </p>
                      </TableCell>

                      <TableCell>
                        {leave.attachment_url || leave.attachment?.file_path ? (
                          (() => {
                            const rawPath = leave.attachment_url || leave.attachment?.file_path || "";
                            const url = getStorageUrl(rawPath);
                            const isImage = /\.(jpg|jpeg|png)$/i.test(rawPath);
                            return isImage ? (
                              <button
                                type="button"
                                onClick={() => setPreviewImageUrl(url)}
                                className="text-blue hover:underline text-xs flex items-center gap-1 font-medium"
                              >
                                <FileText size={13} />
                                Lihat
                              </button>
                            ) : (
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue hover:underline text-xs flex items-center gap-1 font-medium"
                              >
                                <FileText size={13} />
                                Lihat
                              </a>
                            );
                          })()
                        ) : (
                          <span className="text-xs text-text-muted">-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(leave.school_approval_status)}>
                          {getStatusText(leave.school_approval_status)}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(leave.company_approval_status)}>
                          {getStatusText(leave.company_approval_status)}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Detail Button - Standard AGENTS.md 5.G */}
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                              router.push(`/dashboard/general/leaves/${leave.id}`)
                            }
                            title="Lihat Detail"
                          >
                            <Eye size={14} className="text-blue" />
                          </Button>

                          {/* Quick Verification Actions */}
                          {(canSchoolApproveHere || canCompanyApproveHere) && (
                            <PermissionGate canAccess={canApprove}>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleVerifyClick(leave, "Approved")}
                                title="Setujui Izin"
                              >
                                <Check size={14} className="text-teal" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleVerifyClick(leave, "Rejected")}
                                title="Tolak Izin"
                              >
                                <X size={14} className="text-danger" />
                              </Button>
                            </PermissionGate>
                          )}

                          {/* Edit Button - Standard AGENTS.md 5.G */}
                          {canEditHere && (
                            <Button
                              variant="outline"
                              size="icon-sm"
                              onClick={() =>
                                router.push(`/dashboard/general/leaves/${leave.id}/edit`)
                              }
                              title="Sunting Izin"
                            >
                              <Edit2 size={13} className="text-amber" />
                            </Button>
                          )}

                          {/* Delete / Cancel Button - Standard AGENTS.md 5.G */}
                          {canDeleteHere && (
                            <Button
                              variant="danger"
                              size="icon-sm"
                              onClick={() => handleDeleteClick(leave)}
                              title="Batalkan Izin"
                            >
                              <Trash2 size={13} />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {!isLoading && leaves.length > 0 && (
          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={leaves.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        )}
      </div>

      {/* Alert Confirmation Modal */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={verifyAction === "Approved" ? "success" : "error"}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={handleConfirmAction}
        onClose={closeAlert}
        isLoading={verifyMutation.isPending || deleteMutation.isPending}
      />

      {/* Image Preview Modal */}
      <Modal
        isOpen={!!previewImageUrl}
        onClose={() => setPreviewImageUrl(null)}
        title="Berkas Bukti / Lampiran"
      >
        <div className="flex flex-col items-center justify-center p-4 min-h-75">
          {previewImageUrl ? (
            <div className="relative w-full max-w-2xl aspect-auto min-h-100">
              <Image
                src={previewImageUrl}
                alt="Bukti Lampiran"
                fill
                className="object-contain rounded-lg"
              />
            </div>
          ) : (
            <span className="text-sm text-text-muted">Gagal memuat gambar</span>
          )}
        </div>
      </Modal>
    </div>
  );
}

