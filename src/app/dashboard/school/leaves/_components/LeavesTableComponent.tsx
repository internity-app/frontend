"use client";
import dynamic from "next/dynamic";

import React, { useState, useEffect, useCallback } from "react";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { academicService } from "@/services";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { Check, X, Eye } from "lucide-react";
import { useLeavesQuery } from "@/hooks/queries/useLeaveQueries";
import { useVerifyLeaveMutation } from "@/hooks/mutations/useLeaveMutations";
import { AxiosError } from "axios";
import { VerificationStatus, Leave, QueryParams, ApiErrorResponse } from "@/types";
import { getStorageUrl } from "@/lib/utils";
import { usePagination, useAlertModal, useModalState } from "@/hooks";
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
  
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterPeriodLabel, setFilterPeriodLabel] = useState("");

  const { data: periodsData } = useInternshipPeriodsQuery();
  const activePeriod = periodsData?.data?.find((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => p.is_active && p.academic_year?.is_active);
  const effectiveFilterPeriod = filterPeriod || (activePeriod ? String(activePeriod.id) : "");
  const effectiveFilterPeriodLabel = filterPeriodLabel || (activePeriod ? activePeriod.name : "");

  const fetchPeriodOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await academicService.getInternshipPeriods({ search: query, per_page, active_academic_year: 1 });
    const list = res.data?.data || [];
    return list.map((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => ({
      value: String(p.id),
      label: p.name,
    }));
  }, []);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const queryParams = React.useMemo(() => {
    const params: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) {
      params.search = debouncedSearch.trim();
    }
    if (effectiveFilterPeriod) {
      params.internship_period_id = effectiveFilterPeriod;
    }
    return params;
  }, [currentPage, perPage, debouncedSearch, effectiveFilterPeriod]);

  const { data, isLoading, error } = useLeavesQuery(queryParams);
  const axiosError = error as AxiosError<ApiErrorResponse> | null;
  const verifyMutation = useVerifyLeaveMutation();

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, effectiveFilterPeriod, setCurrentPage]);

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
      {/* Header & Filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-border p-4 rounded-lg shadow-sm">
        <h3 className="text-xs font-bold text-navy uppercase tracking-wider">
          Daftar Pengajuan Izin / Dispensasi
        </h3>
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
          <div className="w-full sm:w-64">
            <AsyncSelect
              placeholder="Periode PKL Aktif"
              value={effectiveFilterPeriod}
              initialLabel={effectiveFilterPeriodLabel}
              onChange={(val, opt) => {
                setFilterPeriod(val);
                setFilterPeriodLabel(opt?.label || "");
              }}
              fetchOptions={fetchPeriodOptions}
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
          <TableHeader>
            <TableRow>
              <TableHead>Siswa</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead>Tipe</TableHead>
              <TableHead>Alasan</TableHead>
              <TableHead>Lampiran</TableHead>
              <TableHead>Status (Sekolah)</TableHead>
              <TableHead>Status (Perusahaan)</TableHead>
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
            ) : axiosError ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-danger text-xs font-medium">
                  {axiosError.response?.data?.message || axiosError.message || "Gagal memuat data."}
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
                    <span className="text-sm font-medium">{leave.leave_type}</span>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[200px] truncate" title={leave.reason}>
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
                      {(leave.school_approval_status === "Pending") && (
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
