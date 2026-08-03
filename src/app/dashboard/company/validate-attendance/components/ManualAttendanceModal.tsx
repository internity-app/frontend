"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { manualAttendanceSchema, ManualAttendanceInput } from "@/schemas";
import { UserCheck, Info, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { Student } from "@/types";

interface ManualAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ManualAttendanceInput) => void;
  selectedStudentForManual: Student | null;
  selectedDate: string;
  isStoringManual: boolean;
}

export default function ManualAttendanceModal({
  isOpen,
  onClose,
  onSubmit,
  selectedStudentForManual,
  selectedDate,
  isStoringManual,
}: ManualAttendanceModalProps) {
  const { handleSubmit } = useForm<ManualAttendanceInput>({
    resolver: zodResolver(manualAttendanceSchema),
    defaultValues: {
      notes: "",
    },
  });

  if (!isOpen || !selectedStudentForManual) return null;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150 cursor-pointer"
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 cursor-default">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
          <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
            <UserCheck size={18} className="text-zinc-500" />
            Absensi Manual (HP Siswa Rusak/Hilang)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="p-6 space-y-4">
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1">
              <div className="text-xs font-bold text-zinc-400 uppercase">Siswa Terpilih</div>
              <div className="text-sm font-bold text-zinc-800">
                {selectedStudentForManual.user?.full_name}
              </div>
              <div className="text-xs text-zinc-500 font-mono mt-0.5">
                NIS: {selectedStudentForManual.student_number}
              </div>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-xs text-zinc-600 space-y-2 leading-relaxed">
              <div className="font-bold text-zinc-950 flex items-center gap-1.5">
                <Info size={14} className="text-zinc-500" />
                Ketentuan Absensi Manual:
              </div>
              <div>
                Sistem akan mencatat kehadiran manual secara otomatis pada tanggal <strong>{selectedDate}</strong>. Waktu jam masuk diset 10 menit sebelum jadwal jam kerja shift siswa, dan waktu jam pulang diset 10 menit setelah jadwal jam pulang. Status absensi otomatis disetujui.
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isStoringManual}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              disabled={isStoringManual}
              isLoading={isStoringManual}
              className="cursor-pointer"
            >
              Konfirmasi Kehadiran
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
