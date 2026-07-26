import React from "react";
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
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-100">
          <div className="p-2.5 rounded-full bg-blue-50 text-blue-600">
            {selectedDetail.type === "year" ? <Calendar size={20} /> : <Clock size={20} />}
          </div>
          <div>
            <h3 className="font-bold text-zinc-900 text-lg">{selectedDetail.data.name}</h3>
            <p className="text-xs text-zinc-500">
              {selectedDetail.type === "year" ? "Data Master Angkatan" : "Jadwal Pelaksanaan PKL"}
            </p>
          </div>
        </div>

        <div className="space-y-3.5 text-sm">
          {selectedDetail.type === "year" ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Keaktifan</span>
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
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Dibuat</span>
                  <span className="font-semibold text-zinc-700 block mt-1">{formatDate(selectedDetail.data.created_at)}</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tahun Ajaran</span>
                  <span className="font-semibold text-zinc-800 block mt-1">{selectedDetail.data.academic_year?.name || "-"}</span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status Periode</span>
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
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Mulai PKL</span>
                  <span className="font-semibold text-zinc-800 block mt-1">{formatDate(selectedDetail.data.start_date)}</span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Selesai PKL</span>
                  <span className="font-semibold text-zinc-800 block mt-1">{formatDate(selectedDetail.data.end_date)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
        <Button variant="outline" size="sm" onClick={onClose} className="cursor-pointer">
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
