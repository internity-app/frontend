import React from "react";
import Modal from "@/components/ui/Modal";
import { Layers, CheckCircle2, User } from "lucide-react";
import Button from "@/components/ui/Button";

import { Major } from "@/types";

interface MajorDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  detailMajor: Major | null;
}

export function MajorDetailModal({ isOpen, onClose, detailMajor }: MajorDetailModalProps) {
  if (!isOpen || !detailMajor) return null;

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
      isOpen={isOpen && !!detailMajor}
      onClose={onClose}
      title="Detail Program Keahlian"
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-100">
          <div className="p-2.5 rounded-full bg-blue-50 text-blue-600">
            <Layers size={20} />
          </div>
          <div>
            <h3 className="font-bold text-zinc-900 text-base">{detailMajor.name}</h3>
            <p className="text-xs text-zinc-500 font-mono">Kode Singkat: {detailMajor.code}</p>
          </div>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="space-y-1">
            <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Kepala Program Keahlian</span>
            <span className="font-semibold text-zinc-800 flex items-center gap-1.5 mt-0.5">
              <User size={14} className="text-zinc-400" />
              {(detailMajor.head_of_major as Record<string, unknown>)?.full_name ? String((detailMajor.head_of_major as Record<string, unknown>).full_name) : (
                <span className="text-xs text-zinc-400 italic">Belum ditentukan</span>
              )}
            </span>
            {(detailMajor.head_of_major as Record<string, unknown>)?.employee_number ? (
              <span className="text-xs text-zinc-400 font-mono block pl-5">
                NIP. {String((detailMajor.head_of_major as Record<string, unknown>).employee_number)}
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2.5">
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Tanggal Dibuat</span>
              <span className="font-semibold text-zinc-800 block mt-1">{formatDate(detailMajor.created_at)}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">ID Jurusan</span>
              <span className="font-mono text-zinc-700 block mt-1">#{detailMajor.id}</span>
            </div>
          </div>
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
