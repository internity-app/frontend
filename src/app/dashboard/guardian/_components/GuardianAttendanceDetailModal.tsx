import React from "react";
import Modal from "@/components/ui/Modal";
import { AttendanceRecord } from "@/types";
import Badge from "@/components/ui/Badge";
import { MapPin, Clock, Calendar, FileText, User } from "lucide-react";

interface GuardianAttendanceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  attendance: AttendanceRecord | null;
}

export default function GuardianAttendanceDetailModal({ isOpen, onClose, attendance }: GuardianAttendanceDetailModalProps) {
  if (!attendance) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Absensi Anak Binaan" size="md">
      <div className="space-y-5 p-1">
        {/* Info Siswa */}
        <div className="bg-primary/5 p-3 rounded-md border border-primary/20 flex items-start gap-2.5">
          <User className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs space-y-0.5">
            <p className="text-text-muted">Nama Siswa</p>
            <p className="font-bold text-navy text-sm">
              {attendance.internship_placement?.student?.full_name ?? "-"}
            </p>
            <p className="text-text-muted font-mono mt-1">
              NIS: {attendance.internship_placement?.student?.student_number ?? "-"} | {attendance.internship_placement?.student?.class?.name ?? "-"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-bg p-3 rounded-md border border-border">
            <p className="text-xs text-text-muted mb-1 flex items-center gap-1"><Calendar size={12} /> Tanggal</p>
            <p className="font-semibold text-navy">
              {attendance.created_at ? new Date(attendance.created_at).toLocaleDateString("id-ID", { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) : "-"}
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
