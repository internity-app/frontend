"use client";

import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Calendar, Clock, CheckCircle2 } from "lucide-react";
import { AcademicYear, InternshipPeriod } from "@/types";

interface AcademicDetailModalProps {
  selectedDetail: { type: "year"; data: AcademicYear } | { type: "period"; data: InternshipPeriod } | null;
  onClose: () => void;
}

export function AcademicDetailModal({ selectedDetail, onClose }: AcademicDetailModalProps) {
  if (!selectedDetail) return null;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <Modal
      isOpen={!!selectedDetail}
      onClose={onClose}
      title={selectedDetail.type === "year" ? "Detail Tahun Ajaran" : "Detail Periode PKL"}
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="p-2.5 rounded-full bg-teal/10 text-teal">
            {selectedDetail.type === "year" ? <Calendar size={20} /> : <Clock size={20} />}
          </div>
          <div>
            <h3 className="font-bold text-navy text-base font-mono">{selectedDetail.data.name}</h3>
            <p className="text-xs text-text-muted">
              {selectedDetail.type === "year" ? "Data Master Angkatan" : "Jadwal Pelaksanaan PKL"}
            </p>
          </div>
        </div>

        <div className="space-y-3.5 text-xs">
          {selectedDetail.type === "year" ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Status Keaktifan</span>
                <span className="mt-1 inline-flex items-center gap-1">
                  {selectedDetail.data.is_active ? (
                    <Badge variant="success">
                      <CheckCircle2 size={12} className="mr-1 inline" /> AKTIF
                    </Badge>
                  ) : (
                    <Badge variant="neutral">
                      NONAKTIF
                    </Badge>
                  )}
                </span>
              </div>
              <div>
                <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Tanggal Dibuat</span>
                <span className="font-semibold text-navy block mt-1 font-mono">{formatDate(selectedDetail.data.created_at)}</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Tahun Ajaran</span>
                <span className="font-semibold text-navy block mt-1 font-mono">{selectedDetail.data.academic_year?.name || "-"}</span>
              </div>
              <div>
                <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Status Periode</span>
                <span className="mt-1 inline-flex items-center gap-1">
                  {selectedDetail.data.is_active ? (
                    <Badge variant="success">
                      <CheckCircle2 size={12} className="mr-1 inline" /> AKTIF
                    </Badge>
                  ) : (
                    <Badge variant="neutral">
                      NONAKTIF
                    </Badge>
                  )}
                </span>
              </div>
              <div>
                <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Tanggal Mulai PKL</span>
                <span className="font-semibold text-navy block mt-1 font-mono">{formatDate(selectedDetail.data.start_date)}</span>
              </div>
              <div>
                <span className="block font-bold text-navy uppercase tracking-wider text-[10px]">Tanggal Selesai PKL</span>
                <span className="font-semibold text-navy block mt-1 font-mono">{formatDate(selectedDetail.data.end_date)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end mt-6 pt-4 border-t border-border">
        <Button variant="ghost" size="sm" onClick={onClose} className="cursor-pointer">
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
