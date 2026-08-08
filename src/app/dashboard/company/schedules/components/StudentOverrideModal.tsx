"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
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
  isSavingOverride,
}: StudentOverrideModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Override Shift Harian Siswa"
      size="md"
      isSubmitting={isSavingOverride}
    >
      <form noValidate onSubmit={onSubmit} className="space-y-4 pt-2">
        {selectedPlacementId ? (
          <div className="bg-bg border border-border rounded-lg p-3 space-y-1">
            <div className="text-xs font-bold text-text-muted uppercase">Siswa Terpilih</div>
            <div className="text-sm font-bold text-navy">
              {selectedPlacement?.student?.full_name || "Nama Siswa"}
            </div>
            <div className="text-xs text-text-muted font-medium">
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
                label: `${alloc.student?.full_name} (${alloc.company_branch?.name || "Cabang"})`,
              })),
            ]}
          />
        )}

        <Input
          label="Tanggal Perubahan *"
          type="date"
          value={scheduleDate}
          onChange={(e) => setScheduleDate(e.target.value)}
        />

        <Select
          label="Pilih Shift Kerja Pengganti *"
          value={selectedWorkScheduleId}
          onChange={(e) => setSelectedWorkScheduleId(e.target.value)}
          options={[
            { value: "", label: "-- Pilih Shift Kerja --" },
            ...workSchedules.map((schedule: WorkSchedule) => ({
              value: String(schedule.id),
              label: `${schedule.name} (${schedule.check_in_start} - ${schedule.check_out_end})`,
            })),
          ]}
        />

        <Textarea
          label="Keterangan / Alasan Pengecualian"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Tuliskan alasan penyesuaian jadwal siswa..."
          rows={3}
        />

        <div className="flex justify-end gap-2 pt-4 border-t border-border">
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
