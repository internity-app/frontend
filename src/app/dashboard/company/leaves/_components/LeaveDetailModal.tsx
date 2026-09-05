"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { useLeaveDetailQuery } from "@/hooks/queries/useLeaveQueries";
import { VerificationStatus } from "@/types";
import { getStorageUrl } from "@/lib/utils";
import { Loader2, FileText, Calendar, Clock, User, Building } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface LeaveDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaveId: number | null;
}

export default function LeaveDetailModal({ isOpen, onClose, leaveId }: LeaveDetailModalProps) {
  const { data: leave, isLoading } = useLeaveDetailQuery(leaveId, isOpen && Boolean(leaveId));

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
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Pengajuan Izin Siswa" size="md">
      {isLoading || !leave ? (
        <div className="flex flex-col items-center justify-center py-10">
          <Loader2 className="animate-spin text-navy mb-4" size={32} />
          <p className="text-sm text-text-muted">Memuat data...</p>
        </div>
      ) : (
        <div className="space-y-6 pb-2">
          <div className="flex flex-col gap-2">
            <h3 className="text-lg font-bold text-navy">
              {leave.internship_placement?.student?.full_name}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
              <User size={14} />
              <span>NIS: {leave.internship_placement?.student?.student_number || "-"}</span>
              <span className="mx-1">•</span>
              <Building size={14} />
              <span>{leave.internship_placement?.company?.name || "-"}</span>
            </div>
          </div>

          <hr className="border-border" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-xs text-text-muted block">Tipe Izin</span>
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
            </div>
            
            <div className="space-y-1">
              <span className="text-xs text-text-muted block">Tanggal</span>
              <div className="flex items-center gap-1.5 text-sm font-medium">
                <Calendar size={14} className="text-navy" />
                {leave.start_date === leave.end_date 
                  ? formatDate(leave.start_date) 
                  : `${formatDate(leave.start_date)} - ${formatDate(leave.end_date)}`}
              </div>
            </div>

            {(leave.start_time || leave.end_time) && (
              <div className="space-y-1 md:col-span-2">
                <span className="text-xs text-text-muted block">Jam Izin (Izin Jam/Setengah Hari)</span>
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Clock size={14} className="text-navy" />
                  {leave.start_time?.slice(0,5) || "-"} s/d {leave.end_time?.slice(0,5) || "-"}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <span className="text-xs text-text-muted block">Alasan / Keterangan</span>
            <div className="bg-bg rounded-lg p-3 text-sm text-navy whitespace-pre-wrap border border-border">
              {leave.reason}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs text-text-muted block">Lampiran</span>
            {leave.attachment_url ? (
              <Button
                variant="outline"
                size="sm"
                className="gap-2 w-full justify-center md:w-auto md:justify-start"
                onClick={() => window.open(getStorageUrl(leave.attachment_url!), "_blank")}
              >
                <FileText size={16} className="text-blue" />
                Lihat Lampiran Dokumen
              </Button>
            ) : (
              <span className="text-sm text-text-muted italic block">Tidak ada dokumen terlampir</span>
            )}
          </div>

          <hr className="border-border" />

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-navy">Status Verifikasi</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-border rounded-lg p-3 space-y-3 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-text-muted">Pihak Sekolah</span>
                  <Badge variant={getStatusBadgeVariant(leave.school_approval_status)}>
                    {getStatusText(leave.school_approval_status)}
                  </Badge>
                </div>
                {leave.school_verified_by_user && (
                  <div className="pt-2 border-t border-border/50">
                    <p className="text-xs text-text-muted mb-1">Diverifikasi oleh:</p>
                    <p className="text-sm font-medium text-navy">{leave.school_verified_by_user.full_name}</p>
                    {leave.school_verified_at && (
                      <p className="text-xs text-text-muted mt-0.5">{formatDate(leave.school_verified_at)}</p>
                    )}
                  </div>
                )}
              </div>
              
              <div className="border border-border rounded-lg p-3 space-y-3 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-text-muted">Pihak Perusahaan</span>
                  <Badge variant={getStatusBadgeVariant(leave.company_approval_status)}>
                    {getStatusText(leave.company_approval_status)}
                  </Badge>
                </div>
                {leave.company_verified_by_user && (
                  <div className="pt-2 border-t border-border/50">
                    <p className="text-xs text-text-muted mb-1">Diverifikasi oleh:</p>
                    <p className="text-sm font-medium text-navy">{leave.company_verified_by_user.full_name}</p>
                    {leave.company_verified_at && (
                      <p className="text-xs text-text-muted mt-0.5">{formatDate(leave.company_verified_at)}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
