"use client";

import React from "react";
import { Sliders, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button";

interface StudentOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedPlacementId: string;
  setSelectedPlacementId: (val: string) => void;
  activePlacements: any[];
  selectedPlacement: any;
  scheduleDate: string;
  setScheduleDate: (val: string) => void;
  selectedWorkScheduleId: string;
  setSelectedWorkScheduleId: (val: string) => void;
  workSchedules: any[];
  notes: string;
  setNotes: (val: string) => void;
  isSavingOverride: boolean;
}

export default function StudentOverrideModal({
  isOpen,
  onClose,
  onSubmit,
  selectedPlacementId,
  setSelectedPlacementId,
  activePlacements,
  selectedPlacement,
  scheduleDate,
  setScheduleDate,
  selectedWorkScheduleId,
  setSelectedWorkScheduleId,
  workSchedules,
  notes,
  setNotes,
  isSavingOverride
}: StudentOverrideModalProps) {
  if (!isOpen) return null;

  return (
    <div 
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150 cursor-pointer"
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 cursor-default">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
          <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
            <Sliders size={18} className="text-zinc-500" />
            Override Shift Harian Siswa
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
          >
            <ChevronRight size={16} className="rotate-90" />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="p-6 space-y-4">
            {selectedPlacementId ? (
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1.5 animate-in fade-in">
                <div className="text-xs font-bold text-zinc-400 uppercase">Siswa Terpilih</div>
                <div className="text-sm font-bold text-zinc-800">
                  {selectedPlacement?.student?.full_name}
                </div>
                <div className="text-xs text-zinc-500 font-medium">
                  Cabang: {selectedPlacement?.company_branch?.name || "Cabang Utama"}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 animate-in fade-in">
                <label className="text-sm font-bold text-zinc-700">Pilih Siswa</label>
                <select
                  value={selectedPlacementId}
                  onChange={(e) => setSelectedPlacementId(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                  required
                >
                  <option value="">-- Pilih Siswa --</option>
                  {activePlacements.map((alloc: any) => (
                    <option key={alloc.id} value={alloc.id}>
                      {alloc.student?.full_name} ({alloc.company_branch?.name || "Cabang"})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-700">Tanggal Perubahan</label>
              <input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-700">Pilih Shift Kerja Pengganti</label>
              <select
                value={selectedWorkScheduleId}
                onChange={(e) => setSelectedWorkScheduleId(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer"
                required
              >
                <option value="">-- Pilih Shift Kerja --</option>
                {workSchedules.map((schedule: any) => (
                  <option key={schedule.id} value={schedule.id}>
                    {schedule.name} ({schedule.check_in_start} - {schedule.check_out_end})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-700">Alasan / Catatan Khusus</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misalnya: Tukar shift malam, dispensasi khusus kegiatan sekolah..."
                rows={3}
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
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
              disabled={isSavingOverride}
              isLoading={isSavingOverride}
            >
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
