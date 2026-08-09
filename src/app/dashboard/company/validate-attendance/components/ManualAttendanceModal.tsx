"use client";

import React, { useState } from "react";
import { UserCheck, Info, X, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { placementService } from "@/services";
import { Placement } from "@/types";

interface ManualAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { studentId: number, date: string }) => void;
  isStoringManual: boolean;
}

export default function ManualAttendanceModal({
  isOpen,
  onClose,
  onSubmit,
  isStoringManual,
}: ManualAttendanceModalProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [selectedStudentMeta, setSelectedStudentMeta] = useState<AsyncSelectOption | null>(null);
  const [manualDate, setManualDate] = useState<string>(new Date().toISOString().split("T")[0]);

  if (!isOpen) return null;

  const fetchStudentOptions = async ({ search, per_page = 20 }: { search: string, per_page?: number }): Promise<AsyncSelectOption[]> => {
    try {
      const res = await placementService.getPlacements({
        status: "Active",
        search: search.trim() || undefined,
        per_page: 50
      });
      const placements = res.data?.data || res.data || [];
      return placements.map((p: Placement) => {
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
    onSubmit({ studentId: selectedStudentId, date: manualDate });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Absensi Manual (HP Siswa Rusak/Hilang)" size="md">
        {/* Form Body */}
        <form onSubmit={handleConfirm}>
          <div className="space-y-5">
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

            <div className="space-y-1.5">
              <Input
                type="date"
                label="Tanggal Presensi *"
                id="manual_date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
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

          {/* Footer Actions */}
          <div className="pt-4 border-t border-border flex justify-end gap-2 mt-6">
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
    </Modal>
  );
}
