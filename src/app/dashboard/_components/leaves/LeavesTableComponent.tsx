"use client";

import React, { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { Check, X, Eye } from "lucide-react";
import { useLeavesQuery } from "@/hooks/queries/useLeaveQueries";
import { useVerifyLeaveMutation } from "@/hooks/mutations/useLeaveMutations";
import { VerificationStatus, Leave } from "@/types";
import { getStorageUrl } from "@/lib/utils";
import { usePagination, useAlertModal } from "@/hooks";
import { DEFAULT_PAGE_SIZE } from "@/constants";

interface LeavesTableComponentProps {
  role: "school" | "company";
}

export default function LeavesTableComponent({ role }: LeavesTableComponentProps) {
  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const { data, isLoading } = useLeavesQuery({ page: currentPage, per_page: perPage });
  const verifyMutation = useVerifyLeaveMutation();

  const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
  const [actionType, setActionType] = useState<"Approved" | "Rejected" | null>(null);
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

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
                    <div className="font-medium text-navy">{leave.student_name || leave.internship_placement?.student?.user?.full_name || "Tidak diketahui"}</div>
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
                    {((role === "school" && leave.school_approval_status === "Pending") || 
                      (role === "company" && leave.company_approval_status === "Pending")) ? (
                      <div className="flex justify-end gap-1">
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
                      </div>
                    ) : (
                      <span className="text-xs text-text-muted">Diverifikasi</span>
                    )}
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
    </div>
  );
}
