"use client";

import React, { useState } from "react";
import { UserCheck, Info, X, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { placementService } from "@/services";

interface ManualAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (studentId: number) => void;
  selectedDate: string;
  isStoringManual: boolean;
}

export default function ManualAttendanceModal({
  isOpen,
  onClose,
  onSubmit,
  selectedDate,
  isStoringManual,
}: ManualAttendanceModalProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [selectedStudentMeta, setSelectedStudentMeta] = useState<AsyncSelectOption | null>(null);

  if (!isOpen) return null;

  const fetchStudentOptions = async ({ search, per_page = 20 }: { search: string, per_page?: number }): Promise<AsyncSelectOption[]> => {
    try {
      const res = await placementService.getPlacements({
        status: "Active",
        search: search.trim() || undefined,
        per_page: 50
      });
      const placements = res.data?.data || res.data || [];
      return placements.map((p: any) => {
        const student = p.student;
        const studentName = student?.user?.full_name || student?.full_name || "Siswa";
        const studentNis = student?.student_number || student?.nis ? `NIS: ${student?.student_number || student?.nis}` : "";
        const classNameStr = student?.class?.name ? ` • Kelas: ${student.class.name}` : "";
        const companyName = p.company?.name ? ` (${p.company.name})` : "";
        const sublabelStr = [studentNis, classNameStr, companyName].filter(Boolean).join("").trim();

        return {
          value: student?.id || p.student_id,
          label: studentName,
          sublabel: sublabelStr || "Siswa PKL",
          raw: p
        };
      });
    } catch (err) {
      console.error("Gagal mengambil daftar siswa aktif untuk absensi manual:", err);
      return [];
    }
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    onSubmit(selectedStudentId);
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy/50 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-white border border-border rounded-xl shadow-2xl animate-in zoom-in-95 duration-200 cursor-default relative my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-zinc-50 rounded-t-xl shrink-0">
          <h3 className="text-base md:text-lg font-bold text-navy flex items-center gap-2">
            <UserCheck size={20} className="text-teal" />
            Absensi Manual (HP Siswa Rusak/Hilang)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-navy hover:bg-zinc-100 rounded-md transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleConfirm} className="flex flex-col flex-1 min-h-0 overflow-y-auto">
          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.03em] text-text-muted block">
                Cari & Pilih Siswa PKL Aktif *
              </label>
              <AsyncSelect
                value={selectedStudentId || ""}
                onChange={(val, opt) => {
                  setSelectedStudentId(val ? Number(val) : null);
                  setSelectedStudentMeta(opt || null);
                }}
                fetchOptions={fetchStudentOptions}
                placeholder="Ketik nama atau NIS siswa..."
              />
            </div>

            {/* Selected Student Preview Badge Card */}
            {selectedStudentMeta && (
              <div className="p-3.5 border border-teal/30 bg-teal-50/40 rounded-lg flex items-center gap-3 animate-in fade-in duration-200">
                <CheckCircle2 size={20} className="text-teal shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-teal uppercase tracking-wider">Siswa Terpilih</div>
                  <div className="text-sm font-bold text-navy truncate">{selectedStudentMeta.label}</div>
                  <div className="text-xs text-text-muted font-mono truncate">{selectedStudentMeta.sublabel}</div>
                </div>
              </div>
            )}

            {/* Information Notice */}
            <div className="bg-zinc-50 border border-border rounded-lg p-3.5 text-xs text-zinc-600 space-y-2 leading-relaxed">
              <div className="font-bold text-navy flex items-center gap-1.5">
                <Info size={14} className="text-teal shrink-0" />
                Ketentuan Presensi Manual:
              </div>
              <p className="text-text-muted">
                Sistem akan mencatat presensi manual secara otomatis pada tanggal <strong>{selectedDate}</strong>. Waktu jam masuk diset 10 menit sebelum jadwal shift siswa, dan waktu jam pulang diset 10 menit setelah jadwal pulang. Status presensi otomatis disetujui.
              </p>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-border bg-zinc-50 flex justify-end gap-2.5 rounded-b-xl shrink-0 mt-auto">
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
              disabled={isStoringManual || !selectedStudentId}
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
