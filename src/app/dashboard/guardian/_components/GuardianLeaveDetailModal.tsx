"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { formatDate, getStorageUrl } from "@/lib/utils";
import { ExternalLink, User, RefreshCw } from "lucide-react";
import { useLeaveDetailQuery } from "@/hooks/queries/useAttendanceQueries";

interface GuardianLeaveDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaveId: number | null;
}

export function GuardianLeaveDetailModal({ isOpen, onClose, leaveId }: GuardianLeaveDetailModalProps) {
  const { data: leave, isLoading } = useLeaveDetailQuery(leaveId, isOpen);

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Pengajuan Izin/Sakit Anak Binaan" size="md">
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-3">
          <RefreshCw size={28} className="text-teal animate-spin" />
          <p className="text-xs text-text-muted">Memuat data pengajuan izin...</p>
        </div>
      ) : !leave ? (
        <div className="text-center py-10 text-text-muted text-sm">
          Data izin tidak ditemukan.
        </div>
      ) : (
        <div className="space-y-4">
          {/* Info Siswa */}
          <div className="bg-teal/5 p-3 rounded-md border border-teal/20 flex items-start gap-2.5">
            <User className="h-5 w-5 text-teal shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <p className="text-text-muted">Nama Siswa</p>
              <p className="font-bold text-navy text-sm">
                {leave.internship_placement?.student?.full_name ?? "-"}
              </p>
              <p className="text-text-muted font-mono mt-1">
                NIS: {leave.internship_placement?.student?.student_number ?? "-"} | {leave.internship_placement?.student?.class?.name ?? "-"}
              </p>
            </div>
          </div>

          <div className="flex justify-between items-center bg-bg/50 p-4 rounded-lg border border-border/50">
            <div>
              <p className="text-sm text-text-muted mb-1">Tipe Ketidakhadiran</p>
              <p className="font-semibold text-navy">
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
              </p>
            </div>
            <Badge 
              variant={
                leave.school_approval_status === "Approved" ? "success" : 
                leave.school_approval_status === "Rejected" ? "danger" : "warning"
              }
            >
              {leave.school_approval_status === "Approved" ? "Disetujui" : leave.school_approval_status === "Rejected" ? "Ditolak" : "Menunggu Verifikasi"}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-text-muted mb-1">Tanggal Mulai</p>
              <p className="font-medium text-navy">{formatDate(leave.start_date)}</p>
            </div>
            <div>
              <p className="text-sm text-text-muted mb-1">Tanggal Selesai</p>
              <p className="font-medium text-navy">{formatDate(leave.end_date)}</p>
            </div>
          </div>

          {Boolean(leave.start_time || leave.end_time) && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-text-muted mb-1">Jam Mulai</p>
                <p className="font-mono text-navy font-medium">{leave.start_time || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted mb-1">Jam Selesai</p>
                <p className="font-mono text-navy font-medium">{leave.end_time || "-"}</p>
              </div>
            </div>
          )}

          <div>
            <p className="text-sm text-text-muted mb-1">Alasan / Keterangan</p>
            <div className="bg-bg p-3 rounded-lg border border-border/50 text-sm text-navy">
              {leave.reason || "-"}
            </div>
          </div>

          {(leave.attachment_url || leave.attachment?.file_path) && typeof (leave.attachment_url || leave.attachment?.file_path) === 'string' && (
            <div>
              <p className="text-sm text-text-muted mb-1">Lampiran / Bukti Dokumen</p>
              <a 
                href={getStorageUrl(leave.attachment_url || leave.attachment?.file_path)} 
                target="_blank" 
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg text-sm font-medium text-teal hover:bg-bg transition-colors"
              >
                Lihat Dokumen Terlampir <ExternalLink size={16} />
              </a>
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-border mt-2">
            <Button variant="outline" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

