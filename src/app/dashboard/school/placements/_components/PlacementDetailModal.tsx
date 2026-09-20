"use client";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Loader2 } from "lucide-react";
import { usePlacementDetailQuery } from '@/hooks/queries/school/placementsQueries';

interface PlacementDetailModalProps {
  placementId: number | null;
  onClose: () => void;
}

export default function PlacementDetailModal({ placementId, onClose }: PlacementDetailModalProps) {
  const { data: placement, isLoading } = usePlacementDetailQuery(placementId);

  if (!placementId) return null;

  const translateStatus = (status: string) => {
    switch (status) {
      case "Active": return "Aktif PKL";
      case "Completed": return "Selesai PKL";
      case "Draft": return "Draf";
      case "Pending": return "Menunggu Persetujuan Perusahaan";
      case "Cancelled": return "Dibatalkan";
      case "Dropped": return "Putus PKL";
      default: return status || "-";
    }
  };

  const getPlacementTypeLabel = (type?: string | null) => {
    switch (type) {
      case "Industry": return "Industri (DUDI)";
      case "Entrepreneurship": return "Wirausaha";
      default: return type || "-";
    }
  };

  return (
    <>
      <Modal
      isOpen={!!placementId}
      onClose={onClose}
      title="Detail Penempatan Siswa"
    >
      <div className="space-y-4">
        {isLoading || !placement ? (
          <div className="flex justify-center items-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-teal-internity" />
          </div>
        ) : (
          <>
            <div className="border-b border-slate-200 pb-4">
          <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Nama Siswa / NIS</span>
          <h3 className="text-lg font-bold text-navy-internity">{placement.student?.full_name || "Siswa"}</h3>
          <span className="text-sm text-slate-500 font-mono">NIS: {placement.student?.student_number}</span>
        </div>

        <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
          <div>
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Tipe Penempatan</span>
            <span className={`inline-flex rounded border px-2 py-0.5 mt-0.5 text-xs font-bold ${
              placement.placement_type === "Industry" 
                ? "bg-slate-50 text-teal-internity border-teal-internity/20" 
                : "bg-slate-50 text-navy-internity border-slate-200"
            }`}>
              {getPlacementTypeLabel(placement.placement_type)}
            </span>
          </div>
          <div>
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Status Penempatan</span>
            <span className="mt-0.5 block">
              {placement.status === "Active" ? (
                <Badge variant="success">{translateStatus(placement.status)}</Badge>
              ) : placement.status === "Completed" ? (
                <Badge variant="neutral">{translateStatus(placement.status)}</Badge>
              ) : placement.status === "Failed" ? (
                <Badge variant="danger">{translateStatus(placement.status)}</Badge>
              ) : (
                <Badge variant="warning">{translateStatus(placement.status)}</Badge>
              )}
            </span>
          </div>

          <div className="col-span-2 border-t border-slate-200 pt-3">
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Perusahaan</span>
            {placement.company ? (
              <div className="mt-0.5">
                <span className="font-bold text-navy-internity text-base block">{placement.company.name}</span>
                {placement.company_branch && (
                  <span className="text-xs text-slate-500 block mt-0.5">Cabang: {placement.company_branch.name}</span>
                )}
              </div>
            ) : (
              <span className="text-slate-500 italic mt-0.5 block">Bukan PKL Di Perusahaan</span>
            )}
          </div>

          <div className="col-span-2 border-t border-slate-200 pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Periode PKL</span>
              <span className="font-semibold text-navy-internity">{placement.internship_period?.name || "-"}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Template Sidang (Sekolah)</span>
              <span className="font-semibold text-navy-internity">{placement.school_assessment_template?.name || placement.assessment_template?.name || "-"}</span>
            </div>
          </div>

          <div className="col-span-2 border-t border-slate-200 pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Pembimbing Sekolah</span>
              <span className="font-semibold text-navy-internity">{placement.school_supervisor?.full_name ?? placement.school_supervisor?.employee_number ?? "-"}</span>
            </div>
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Pembimbing Industri</span>
              <span className="font-semibold text-navy-internity">{placement.company_supervisor?.full_name ?? placement.company_supervisor?.phone_number ?? "-"}</span>
            </div>
          </div>

          <div className="col-span-2 border-t border-slate-200 pt-3 grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Tanggal Mulai PKL</span>
              <span className="font-semibold text-navy-internity font-mono">
                {placement.start_date ? new Date(placement.start_date).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-"}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Tanggal Selesai PKL</span>
              <span className="font-semibold text-navy-internity font-mono">
                {placement.end_date ? new Date(placement.end_date).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-"}
              </span>
            </div>
          </div>

          {placement.notes && (
            <div className="col-span-2 border-t border-slate-200 pt-3">
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Catatan Penempatan</span>
              <p className="mt-1 text-sm text-navy-internity bg-slate-50 p-2.5 rounded border border-slate-200 whitespace-pre-line leading-relaxed">
                {placement.notes}
              </p>
            </div>
          )}

          </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="cursor-pointer"
          >
            Tutup
          </Button>
        </div>
        </>
        )}
      </div>
      </Modal>
    </>
  );
}