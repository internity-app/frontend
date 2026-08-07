"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { attendanceValidationSchema, AttendanceValidationInput } from "@/schemas";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { Attendance } from "@/types";

interface AttendanceVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: AttendanceValidationInput) => void;
  selectedAttendance: Attendance | null;
  verificationStatus: string;
  isOvertime: boolean;
  notes: string;
  isPending: boolean;
}

export default function AttendanceVerifyModal({
  isOpen,
  onClose,
  onSubmit,
  selectedAttendance,
  verificationStatus,
  isOvertime,
  notes,
  isPending,
}: AttendanceVerifyModalProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AttendanceValidationInput>({
    resolver: zodResolver(attendanceValidationSchema),
    defaultValues: {
      verification_status: (verificationStatus as "Approved" | "Rejected") || "Approved",
      is_overtime: isOvertime,
      notes: notes,
    },
  });

  const statusVal = watch("verification_status");
  const overtimeVal = watch("is_overtime");

  useEffect(() => {
    if (isOpen) {
      setValue("verification_status", (verificationStatus as "Approved" | "Rejected") || "Approved");
      setValue("is_overtime", isOvertime);
      setValue("notes", notes);
    }
  }, [isOpen, verificationStatus, isOvertime, notes, setValue]);

  if (!isOpen || !selectedAttendance) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Validasi Absensi Siswa" size="md">
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-4">
          <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1">
            <div className="text-sm font-semibold text-zinc-500 uppercase tracking-wide">Nama Siswa</div>
            <div className="text-base font-bold text-zinc-900">
              {selectedAttendance.student?.user?.full_name || selectedAttendance.student?.full_name || selectedAttendance.internship_placement?.student?.user?.full_name || "Siswa"}
            </div>
            <div className="text-sm font-mono text-zinc-500">
              Lokasi Presensi: {selectedAttendance.attendance_location}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="verify_status_select" className="text-sm font-semibold text-zinc-700 block">
              Status Absensi *
            </label>
            <Select
              id="verify_status_select"
              value={statusVal}
              onChange={(e) => setValue("verification_status", e.target.value as "Approved" | "Rejected")}
              error={errors.verification_status?.message}
              options={[
                { value: "Approved", label: "Setujui Kehadiran" },
                { value: "Rejected", label: "Tolak Kehadiran" },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 pt-2">
              <input
                type="checkbox"
                id="is_overtime_checkbox"
                checked={!!overtimeVal}
                onChange={(e) => setValue("is_overtime", e.target.checked)}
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

          <Textarea
            label="Catatan Pembimbing (Opsional)"
            id="notes"
            {...register("notes")}
            error={errors.notes?.message}
            placeholder="Tuliskan catatan verifikasi..."
            rows={3}
          />
        </div>

        <div className="pt-4 border-t border-zinc-100 flex justify-end gap-2 mt-6">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="solid" disabled={isPending} isLoading={isPending} className="cursor-pointer">
            Simpan Validasi
          </Button>
        </div>
      </form>
    </Modal>
  );
}
