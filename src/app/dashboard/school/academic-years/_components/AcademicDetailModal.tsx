"use client";

import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Calendar, Clock, CheckCircle2, Loader2 } from "lucide-react";
import { useAcademicYearDetailQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodDetailQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { InternshipPeriod } from "@/types";

interface AcademicDetailModalProps {
  selectedDetail: { type: "year" | "period"; id: number } | null;
  onClose: () => void;
}

export function AcademicDetailModal({ selectedDetail, onClose }: AcademicDetailModalProps) {
  const isYear = selectedDetail?.type === "year";
  const isPeriod = selectedDetail?.type === "period";

  const { data: yearData, isLoading: isYearLoading } = useAcademicYearDetailQuery(
    isYear ? selectedDetail?.id : null
  );

  const { data: periodData, isLoading: isPeriodLoading } = useInternshipPeriodDetailQuery(
    isPeriod ? selectedDetail?.id : null
  );

  if (!selectedDetail) return null;

  const data = isYear ? yearData : periodData;
  const isLoading = isYear ? isYearLoading : isPeriodLoading;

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
      {isLoading || !data ? (
        <div className="flex justify-center p-8">
          <Loader2 className="animate-spin text-teal-internity" size={32} />
        </div>
      ) : (
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
          <div className="p-2.5 rounded-full bg-teal-internity/10 text-teal-internity">
            {selectedDetail.type === "year" ? <Calendar size={20} /> : <Clock size={20} />}
          </div>
          <div>
            <h3 className="font-bold text-navy-internity text-base font-mono">{data.name}</h3>
            <p className="text-xs text-slate-500">
              {selectedDetail.type === "year" ? "Data Master Angkatan" : "Jadwal Pelaksanaan PKL"}
            </p>
          </div>
        </div>

        <div className="space-y-3.5 text-xs">
          {selectedDetail.type === "year" && 'is_active' in data ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Status Keaktifan</span>
                <span className="mt-1 inline-flex items-center gap-1">
                  {data.is_active ? (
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
                <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Tanggal Dibuat</span>
                <span className="font-semibold text-navy-internity block mt-1 font-mono">{formatDate(data.created_at)}</span>
              </div>
            </div>
          ) : isPeriod && 'academic_year' in data ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Tahun Ajaran</span>
                <span className="font-semibold text-navy-internity block mt-1 font-mono">{(data as InternshipPeriod).academic_year?.name || "-"}</span>
              </div>
              <div>
                <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Status Periode</span>
                <span className="mt-1 inline-flex items-center gap-1">
                  {data.is_active ? (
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
                <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Tanggal Mulai PKL</span>
                <span className="font-semibold text-navy-internity block mt-1 font-mono">{formatDate((data as InternshipPeriod).start_date)}</span>
              </div>
              <div>
                <span className="block font-bold text-navy-internity uppercase tracking-wider text-xs">Tanggal Selesai PKL</span>
                <span className="font-semibold text-navy-internity block mt-1 font-mono">{formatDate((data as InternshipPeriod).end_date)}</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      )}
      <div className="flex items-center justify-end mt-6 pt-4 border-t border-slate-200">
        <Button variant="ghost" size="sm" onClick={onClose} className="cursor-pointer">
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
