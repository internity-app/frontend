import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";

import { Attendance } from "@/types";

interface AttendanceVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedAttendance: Attendance | null;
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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Validasi Absensi Siswa"
      size="md"
    >
      <form onSubmit={onSubmit}>
        <div className="space-y-4">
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

        <div className="pt-4 border-t border-zinc-100 flex justify-end gap-2 mt-6">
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
    </Modal>
  );
}
