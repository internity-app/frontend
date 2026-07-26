"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

import { InternshipPlacement, WorkSchedule } from "@/types";

interface StudentOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  selectedPlacementId: string;
  setSelectedPlacementId: (val: string) => void;
  activePlacements: InternshipPlacement[];
  selectedPlacement: InternshipPlacement | undefined;
  scheduleDate: string;
  setScheduleDate: (val: string) => void;
  selectedWorkScheduleId: string;
  setSelectedWorkScheduleId: (val: string) => void;
  workSchedules: WorkSchedule[];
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
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Override Shift Harian Siswa"
      size="md"
      isSubmitting={isSavingOverride}
    >
      <form onSubmit={onSubmit} className="space-y-4 pt-2">
        {selectedPlacementId ? (
          <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1">
            <div className="text-xs font-bold text-zinc-400 uppercase">Siswa Terpilih</div>
            <div className="text-sm font-bold text-zinc-800">
              {selectedPlacement?.student?.full_name || "Nama Siswa"}
            </div>
            <div className="text-xs text-zinc-500 font-medium">
              Cabang: {selectedPlacement?.company_branch?.name || "Cabang Utama"}
            </div>
          </div>
        ) : (
          <Select
            label="Pilih Siswa *"
            value={selectedPlacementId}
            onChange={(e) => setSelectedPlacementId(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Siswa --" },
              ...activePlacements.map((alloc: InternshipPlacement) => ({
                value: String(alloc.id),
                label: `${alloc.student?.full_name} (${alloc.company_branch?.name || "Cabang"})`
              }))
            ]}
            required
          />
        )}

        <Input
          label="Tanggal Perubahan *"
          type="date"
          value={scheduleDate}
          onChange={(e) => setScheduleDate(e.target.value)}
          required
        />

        <Select
          label="Pilih Shift Kerja Pengganti *"
          value={selectedWorkScheduleId}
          onChange={(e) => setSelectedWorkScheduleId(e.target.value)}
          options={[
            { value: "", label: "-- Pilih Shift Kerja --" },
            ...workSchedules.map((schedule: WorkSchedule) => ({
              value: String(schedule.id),
              label: `${schedule.name} (${schedule.check_in_start} - ${schedule.check_out_end})`
            }))
          ]}
          required
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider">
            Alasan / Catatan Khusus
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misalnya: Tukar shift malam, dispensasi khusus kegiatan sekolah..."
            rows={3}
            className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSavingOverride}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="solid"
            isLoading={isSavingOverride}
          >
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
