"use client";
import dynamic from "next/dynamic";

import React, { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import Select from "@/components/ui/Select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { Check, X, Eye } from "lucide-react";
import { useLeavesQuery } from "@/hooks/queries/useLeaveQueries";
import { useVerifyLeaveMutation } from "@/hooks/mutations/useLeaveMutations";
import { VerificationStatus, Leave, QueryParams, ApiErrorResponse } from "@/types";
import { getStorageUrl } from "@/lib/utils";
import { usePagination, useAlertModal, useModalState } from "@/hooks";
import { AxiosError } from "axios";
import { useDebounce } from "@/hooks/useDebounce";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
const LeaveDetailModal = dynamic(() => import("./LeaveDetailModal"), { ssr: false });
import SearchInput from "@/components/ui/SearchInput";

export default function LeavesTableComponent() {
  const { hasPermission } = useAuthStore();
  const canApprove = hasPermission("leaves:approve");
  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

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

  const queryParams = React.useMemo(() => {
    const params: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) {
      params.search = debouncedSearch.trim();
    }
    if (effectivePeriodId) {
      params.internship_period_id = effectivePeriodId;
    }
    return params;
  }, [currentPage, perPage, debouncedSearch, effectivePeriodId]);

  const { data, isLoading, error } = useLeavesQuery(queryParams);
  const errorTyped = error as AxiosError<ApiErrorResponse> | null;
  const verifyMutation = useVerifyLeaveMutation();

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, effectivePeriodId, setCurrentPage]);

  const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
  const [detailLeaveId, setDetailLeaveId] = useState<number | null>(null);
  const [actionType, setActionType] = useState<"Approved" | "Rejected" | null>(null);
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const detailModal = useModalState();

  const leaves = data?.data || [];

  useEffect(() => {
    if (data?.meta) {
      setPaginationMeta(data.meta);
    }
  }, [data, setPaginationMeta]);

  const handleVerifyClick = (leave: Leave, action: "Approved" | "Rejected") => {
    setSelectedLeave(leave);
    setActionType(action);
    showAlert({
      title: action === "Approved" ? "Setujui Izin" : "Tolak Izin",
      message: `Apakah Anda yakin ingin ${action === "Approved" ? "menyetujui" : "menolak"} pengajuan izin untuk siswa ini?`,
      variant: action === "Approved" ? "success" : "danger",
      confirmText: action === "Approved" ? "Setujui" : "Tolak",
      showCancel: true,
    });
  };

  const handleVerifyConfirm = () => {
    if (selectedLeave && actionType) {
      verifyMutation.mutate({ id: selectedLeave.id, status: actionType }, {
        onSuccess: () => {
          closeAlert();
          setSelectedLeave(null);
          setActionType(null);
        }
      });
    }
  };

  const handleViewDetail = (id: number) => {
    setDetailLeaveId(id);
    detailModal.setIsOpen(true);
  };

  const getStatusBadgeVariant = (status: VerificationStatus) => {
    switch (status) {
      case "Approved": return "success";
      case "Rejected": return "danger";
      default: return "warning";
    }
  };

  const getStatusText = (status: VerificationStatus) => {
    switch (status) {
      case "Approved": return "Disetujui";
      case "Rejected": return "Ditolak";
      default: return "Menunggu";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-border p-4 rounded-lg shadow-sm">
        <h3 className="text-xs font-bold text-navy uppercase tracking-wider">
          Daftar Pengajuan Izin / Dispensasi
        </h3>
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
          <div className="w-full sm:w-64">
            <Select
              value={effectiveYearId}
              onChange={(e) => handleYearChange(e.target.value)}
              options={yearOptions}
              disabled={isLoadingYears}
            />
          </div>
          <div className="w-full sm:w-64">
            <Select
              value={effectivePeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              options={periodOptions}
              disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
            />
          </div>
          <div className="w-full sm:w-64">
            <SearchInput
              placeholder="Cari nama siswa..."
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
        <Table>
          <TableHeader className="w-auto">
            <TableRow>
              <TableHead className="w-auto">Siswa</TableHead>
              <TableHead className="w-auto">Tanggal</TableHead>
              <TableHead className="w-auto">Tipe</TableHead>
              <TableHead className="w-auto">Alasan</TableHead>
              <TableHead className="w-auto">Lampiran</TableHead>
              <TableHead className="w-auto">Status (Sekolah)</TableHead>
              <TableHead className="w-auto">Status (Perusahaan)</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-text-muted">
                  Memuat data...
                </TableCell>
              </TableRow>
            ) : errorTyped ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-danger text-xs font-medium">
                  {errorTyped.response?.data?.message || errorTyped.message || "Gagal memuat data."}
                </TableCell>
              </TableRow>
            ) : leaves.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-text-muted">
                  Belum ada data pengajuan izin/dispensasi.
                </TableCell>
              </TableRow>
            ) : (
              leaves.map((leave) => (
                <TableRow key={leave.id}>
                  <TableCell>
                    <div className="font-medium text-navy">{leave.internship_placement?.student?.full_name}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {leave.start_date === leave.end_date 
                        ? leave.start_date 
                        : `${leave.start_date} s/d ${leave.end_date}`}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium">
                      {(() => {
                        const types: Record<string, string> = {
                          Sick: "Sakit",
                          Permission: "Izin",
                          Emergency: "Keperluan Mendesak",
                          HalfDay: "Setengah Hari",
                          LateArrival: "Datang Terlambat",
                          EarlyLeave: "Pulang Cepat",
                          Compensation: "Kompensasi",
                          Dispensation: "Dispensasi",
                        };
                        return types[leave.leave_type] || "Lainnya";
                      })()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-50 truncate" title={leave.reason}>
                      {leave.reason}
                    </div>
                  </TableCell>
                  <TableCell>
                    {leave.attachment_url || (leave.attachment && leave.attachment.file_path) ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => window.open(getStorageUrl(leave.attachment_url || leave.attachment?.file_path || ""), "_blank")}
                        title="Lihat Lampiran"
                      >
                        <Eye size={14} className="text-blue" />
                      </Button>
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
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleViewDetail(leave.id)}
                        title="Lihat Detail"
                      >
                        <Eye size={14} className="text-navy" />
                      </Button>
                      {(leave.company_approval_status === "Pending") && (
                        <PermissionGate canAccess={canApprove}>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleVerifyClick(leave, "Approved")}
                            title="Setujui"
                          >
                            <Check size={14} className="text-teal" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleVerifyClick(leave, "Rejected")}
                            title="Tolak"
                          >
                            <X size={14} className="text-danger" />
                          </Button>
                        </PermissionGate>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        current_page={currentPage}
        last_page={lastPage}
        total={total}
        per_page={perPage}
        dataCount={leaves.length}
        onPageChange={setCurrentPage}
        onPerPageChange={setPerPage}
        isLoading={isLoading}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={() => {
          closeAlert();
          setSelectedLeave(null);
          setActionType(null);
        }}
        title={alertConfig.title}
        message={alertConfig.message}
        type={actionType === "Approved" ? "success" : "error"}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={handleVerifyConfirm}
        isLoading={verifyMutation.isPending}
      />

      {detailModal.isOpen && (
        <LeaveDetailModal
          isOpen={detailModal.isOpen}
          onClose={() => {
            detailModal.closeModal();
            setDetailLeaveId(null);
          }}
          leaveId={detailLeaveId}
        />
      )}
      </div>
    </div>
  );
}
