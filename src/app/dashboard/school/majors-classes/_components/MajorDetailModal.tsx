"use client";

import Modal from "@/components/ui/Modal";
import { Layers, User, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { useMajorDetailQuery } from '@/hooks/queries/school/majorsQueries';

interface MajorDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  majorId: number | null;
}

export function MajorDetailModal({ isOpen, onClose, majorId }: MajorDetailModalProps) {
  const { data: detailMajor, isLoading } = useMajorDetailQuery(majorId);

  if (!isOpen || !majorId) return null;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const headOfMajorName = detailMajor?.head_of_major?.full_name;
  const headOfMajorNip = detailMajor?.head_of_major?.employee_number;

  return (
    <Modal
      isOpen={isOpen && !!majorId}
      onClose={onClose}
      title="Detail Program Keahlian"
      size="md"
    >
      {isLoading || !detailMajor ? (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-teal-internity" />
        </div>
      ) : (
        <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
          <div className="p-2.5 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <h3 className="font-bold text-navy-internity text-base">{detailMajor.name}</h3>
            <p className="text-xs text-slate-500 font-mono">Kode Singkat: {detailMajor.code || "-"}</p>
          </div>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="space-y-1">
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Kepala Program Keahlian (Kaprog)</span>
            <span className="font-semibold text-navy-internity flex items-center gap-1.5 mt-0.5">
              <User size={14} className="text-slate-500 shrink-0" />
              {headOfMajorName ? (
                <span>{headOfMajorName}</span>
              ) : (
                <span className="text-xs text-slate-500 italic">Belum ditentukan</span>
              )}
            </span>
            {headOfMajorNip && (
              <span className="text-xs text-slate-500 font-mono block pl-5">
                NIP. {headOfMajorNip}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2.5">
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Tanggal Dibuat</span>
              <span className="font-semibold text-navy-internity block mt-1 font-mono text-xs">{formatDate(detailMajor.created_at)}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">ID Jurusan</span>
              <span className="font-mono text-navy-internity block mt-1 text-xs">#{detailMajor.id}</span>
            </div>
          </div>
        </div>
        </div>
      )}
      <div className="flex items-center justify-end mt-6 pt-4 border-t border-slate-200 gap-2">
        <Button variant="outline" size="sm" onClick={onClose} className="cursor-pointer">
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
