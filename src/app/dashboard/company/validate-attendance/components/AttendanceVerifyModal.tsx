"use client";

import React from "react";
import { UserCheck, X } from "lucide-react";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";

interface AttendanceVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedAttendance: any;
  verificationStatus: string;
  setVerificationStatus: (val: string) => void;
  isOvertime: boolean;
  setIsOvertime: (val: boolean) => void;
  notes: string;
  setNotes: (val: string) => void;
  isPending: boolean;
}

export default function AttendanceVerifyModal({
  isOpen,
  onClose,
  onSubmit,
  selectedAttendance,
  verificationStatus,
  setVerificationStatus,
  isOvertime,
  setIsOvertime,
  notes,
  setNotes,
  isPending
}: AttendanceVerifyModalProps) {
  if (!isOpen || !selectedAttendance) return null;

  return (
    <div 
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150 cursor-pointer"
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 cursor-default">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
          <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
            <UserCheck size={18} className="text-zinc-500" />
            Validasi Absensi Siswa
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="p-6 space-y-4">
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1">
              <div className="text-sm font-semibold text-zinc-500 uppercase tracking-wide">Nama Siswa</div>
              <div className="text-base font-bold text-zinc-900">
                {selectedAttendance.internshipPlacement?.student?.user?.full_name}
              </div>
              <div className="text-sm font-mono text-zinc-500">
                Lokasi Presensi: {selectedAttendance.attendance_location}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="verify_status_select" className="text-sm font-semibold text-zinc-700 block">Status Absensi</label>
              <Select
                id="verify_status_select"
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value)}
                options={[
                  { value: "Approved", label: "Setujui Kehadiran" },
                  { value: "Rejected", label: "Tolak Kehadiran" }
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 pt-2">
                <input
                  type="checkbox"
                  id="is_overtime_checkbox"
                  checked={isOvertime}
                  onChange={(e) => setIsOvertime(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-900 cursor-pointer accent-zinc-900"
                />
                <label htmlFor="is_overtime_checkbox" className="text-sm font-semibold text-zinc-700 cursor-pointer select-none">
                  Setujui Lembur (Overtime)
                </label>
              </div>
              <p className="text-sm text-zinc-400 leading-normal">
                * Beri tanda centang jika siswa berhak mendapatkan jam lembur untuk kehadiran hari ini.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="verify_notes" className="text-sm font-semibold text-zinc-700 block">Catatan Pembimbing</label>
              <textarea
                id="verify_notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan catatan evaluasi atau alasan penolakan..."
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm md:text-base text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 min-h-[90px]"
              />
            </div>
          </div>

          <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              disabled={isPending}
              isLoading={isPending}
            >
              Simpan Validasi
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
