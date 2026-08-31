import React from "react";
import Modal from "@/components/ui/Modal";
import { AttendanceRecord } from "@/types";
import Badge from "@/components/ui/Badge";
import { MapPin, Clock, Calendar, FileText } from "lucide-react";

interface AttendanceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  attendance: AttendanceRecord | null;
}

export default function AttendanceDetailModal({ isOpen, onClose, attendance }: AttendanceDetailModalProps) {
  if (!attendance) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Absensi" size="md">
      <div className="space-y-5 p-1">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-bg p-3 rounded-md border border-border">
            <p className="text-xs text-text-muted mb-1 flex items-center gap-1"><Calendar size={12} /> Tanggal</p>
            <p className="font-semibold text-navy">
              {(() => {
                const dateVal = attendance.attendance_date || attendance.created_at;
                return dateVal ? new Date(dateVal).toLocaleDateString("id-ID", { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) : "-";
              })()}
            </p>
          </div>
          <div className="bg-bg p-3 rounded-md border border-border">
            <p className="text-xs text-text-muted mb-1 flex items-center gap-1"><MapPin size={12} /> Lokasi Absen</p>
            <p className="font-semibold text-navy capitalize">
              {attendance.attendance_location || "Kantor (Office)"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-bg p-3 rounded-md border border-border">
            <p className="text-xs text-text-muted mb-1 flex items-center gap-1"><Clock size={12} /> Check-In</p>
            <p className="font-semibold text-teal">
              {attendance.check_in_at ? new Date(attendance.check_in_at).toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' }) : "-"}
            </p>
          </div>
          <div className="bg-bg p-3 rounded-md border border-border">
            <p className="text-xs text-text-muted mb-1 flex items-center gap-1"><Clock size={12} /> Check-Out</p>
            <p className="font-semibold text-amber">
              {attendance.check_out_at ? new Date(attendance.check_out_at).toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' }) : "-"}
            </p>
          </div>
        </div>

        <div className="flex gap-3 items-center bg-bg p-3 rounded-md border border-border">
          <div className="flex-1">
            <p className="text-xs text-text-muted mb-1">Status Kehadiran</p>
            <Badge
              variant={
                attendance.attendance_status === "Present" ? "success" :
                attendance.attendance_status === "Late" ? "warning" :
                attendance.attendance_status === "Leave" ? "warning" :
                attendance.attendance_status === "Absent" ? "danger" : "neutral"
              }
            >
              {(() => {
                const statusLabels: Record<string, string> = {
                  Present: "Hadir",
                  Late: "Terlambat",
                  Absent: "Alpa",
                  Leave: "Izin / Sakit",
                  Compensation: "Kompensasi",
                  Sick: "Sakit",
                  Permission: "Izin",
                  Emergency: "Keperluan Mendesak",
                  HalfDay: "Setengah Hari",
                  LateArrival: "Datang Terlambat",
                  EarlyLeave: "Pulang Cepat",
                  Dispensation: "Dispensasi",
                };
                return statusLabels[attendance.attendance_status] || attendance.attendance_status;
              })()}
            </Badge>
          </div>
          <div className="flex-1">
            <p className="text-xs text-text-muted mb-1">Status Verifikasi</p>
            <Badge
              variant={
                attendance.verification_status === "Approved" ? "success" :
                attendance.verification_status === "Rejected" ? "danger" : "warning"
              }
            >
              {attendance.verification_status}
            </Badge>
          </div>
        </div>

        <div className="bg-bg p-3 rounded-md border border-border">
          <p className="text-xs text-text-muted mb-2 flex items-center gap-1"><FileText size={12} /> Catatan Tambahan (Notes)</p>
          <div className="text-sm text-navy bg-white p-3 rounded border border-border min-h-15">
            {attendance.notes ? (
              <p className="whitespace-pre-wrap">{attendance.notes}</p>
            ) : (
              <p className="text-text-muted italic">Tidak ada catatan.</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

