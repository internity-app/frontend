"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { InternshipPlacement } from "@/types";
import { manualAttendanceSchema, ManualAttendanceFormData } from "@/schemas";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";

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

  const { data: placementsData } = usePlacementsQuery({ status: "Active", per_page: 20 }, isOpen);
  const placements = useMemo(() => placementsData?.data || [], [placementsData?.data]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        reset({ date: new Date().toISOString().split("T")[0] });
        setSelectedStudentMeta(null);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, reset]);

  const fetchStudentOptions = useCallback(async ({ search }: { search: string }): Promise<AsyncSelectOption[]> => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? placements.filter((p: InternshipPlacement) =>
          (p.student?.full_name?.toLowerCase() || "").includes(q) ||
          (p.student?.student_number?.toLowerCase() || "").includes(q) ||
          (p.company?.name?.toLowerCase() || "").includes(q)
        )
      : placements;
    return filtered.map((p: InternshipPlacement) => {
      const student = p.student;
      const studentName = student?.full_name ?? "Siswa";
      const studentNis = student?.student_number ? `NIS: ${student.student_number}` : "";
      const classNameStr = student?.class?.name ? ` • Kelas: ${student.class.name}` : "";
      const companyName = p.company?.name ? ` (${p.company.name})` : "";
      const sublabelStr = [studentNis, classNameStr, companyName].filter(Boolean).join("").trim();

      return {
        value: String(p.id),
        label: studentName,
        sublabel: sublabelStr || "Siswa PKL",
        raw: p,
      };
    });
  }, [placements]);

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Absensi Manual (HP Siswa Rusak/Hilang)" size="md">
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.03em] text-text-muted block">
                Cari & Pilih Siswa PKL Aktif *
              </label>
              <Controller
                name="student_id"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    value={field.value ? String(field.value) : ""}
                    onChange={(val, opt) => {
                      field.onChange(val ? Number(val) : undefined);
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
              <div className="p-3.5 border border-teal/30 bg-teal/5 rounded-lg flex items-center gap-3 animate-in fade-in duration-200">
                <CheckCircle2 size={20} className="text-teal shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-teal uppercase tracking-wider">Siswa Terpilih</div>
                  <div className="text-sm font-bold text-navy truncate">{selectedStudentMeta.label}</div>
                  <div className="text-xs text-text-muted font-mono truncate">{selectedStudentMeta.sublabel}</div>
                </div>
              </div>
            )}

            <div className="bg-bg border border-border rounded-lg p-3.5 text-xs text-text-muted space-y-2 leading-relaxed">
              <div className="font-bold text-navy flex items-center gap-1.5">
                <Info size={14} className="text-teal shrink-0" />
                Ketentuan Presensi Manual:
              </div>
              <p className="text-text-muted">
                Sistem akan mencatat presensi manual secara otomatis pada tanggal <strong>{manualDate}</strong>. Waktu jam masuk diset 10 menit sebelum jadwal shift siswa, dan waktu jam pulang diset 10 menit setelah jadwal pulang. Status presensi otomatis disetujui.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-2 mt-6">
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
              variant="solid"
              disabled={isPending || !selectedStudentId}
              isLoading={isPending}
              className="cursor-pointer"
            >
              Konfirmasi Kehadiran
            </Button>
          </div>
        </form>
    </Modal>
  );
}
