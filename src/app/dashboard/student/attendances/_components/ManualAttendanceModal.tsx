"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, CheckCircle2, Save } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { InternshipPlacement } from "@/types";
import { manualAttendanceSchema, ManualAttendanceFormData } from "@/schemas";
import { usePlacementOptionsFetcher } from '@/hooks/queries/school/placementsQueries';

interface ManualAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ManualAttendanceFormData) => void;
  isPending: boolean;
}

export default function ManualAttendanceModal({
  isOpen,
  onClose,
  onSubmit,
  isPending,
}: ManualAttendanceModalProps) {
  const [selectedStudentMeta, setSelectedStudentMeta] = useState<AsyncSelectOption | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ManualAttendanceFormData>({
    resolver: zodResolver(manualAttendanceSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
    },
  });

  const manualDate = useWatch({ control, name: "date" });
  const selectedStudentId = useWatch({ control, name: "student_id" });

  const fetchStudentOptions = usePlacementOptionsFetcher({ status: "Active" });

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        reset({ date: new Date().toISOString().split("T")[0] });
        setSelectedStudentMeta(null);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, reset]);

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Absensi Manual (HP Siswa Rusak/Hilang)" size="md">
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-[0.03em] text-slate-500 block">
              Cari & Pilih Siswa PKL Aktif *
            </label>
            <Controller
              name="student_id"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  value={field.value ? String(field.value) : ""}
                  onChange={(val, opt) => {
                    const rawPlacement = opt?.raw as InternshipPlacement | undefined;
                    const studentId = rawPlacement?.student?.id ?? (val ? Number(val) : undefined);
                    field.onChange(studentId);
                    setSelectedStudentMeta(opt || null);
                  }}
                  fetchOptions={fetchStudentOptions}
                  placeholder="Ketik nama atau NIS siswa..."
                  error={errors.student_id?.message}
                />
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Controller
              name="date"
              control={control}
              render={({ field }) => (
                <Input
                  type="date"
                  label="Tanggal Presensi *"
                  id="manual_date"
                  {...field}
                  error={errors.date?.message}
                />
              )}
            />
          </div>

          {selectedStudentMeta && (
            <div className="p-3.5 border border-teal-internity/30 bg-teal-internity/5 rounded-lg flex items-center gap-3 animate-in fade-in duration-200">
              <CheckCircle2 size={20} className="text-teal-internity shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-teal-internity uppercase tracking-wider">Siswa Terpilih</div>
                <div className="text-sm font-bold text-navy-internity truncate">{selectedStudentMeta.label}</div>
                <div className="text-xs text-slate-500 font-mono truncate">{selectedStudentMeta.sublabel}</div>
              </div>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-500 space-y-2 leading-relaxed">
            <div className="font-bold text-navy-internity flex items-center gap-1.5">
              <Info size={14} className="text-teal-internity shrink-0" />
              Ketentuan Presensi Manual:
            </div>
            <p className="text-slate-500">
              Sistem akan mencatat presensi manual secara otomatis pada tanggal <strong>{manualDate}</strong>. Waktu jam masuk diset 10 menit sebelum jadwal shift siswa, dan waktu jam pulang diset 10 menit setelah jadwal pulang. Status presensi otomatis disetujui.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end gap-2 mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="teal-internity"
            disabled={isPending || !selectedStudentId}
            isLoading={isPending}
            className="cursor-pointer"
          >
                  <Save size={14} /> Konfirmasi Kehadiran
                </Button>
        </div>
      </form>
    </Modal>
  );
}
