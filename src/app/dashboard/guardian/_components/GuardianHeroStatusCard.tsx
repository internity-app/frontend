"use client";

import React from "react";
import Badge from "@/components/ui/Badge";
import { Building2, Calendar, ShieldCheck, CheckCircle2 } from "lucide-react";
import { StudentDashboardData } from "@/types";

interface GuardianHeroStatusCardProps {
  studentData: StudentDashboardData;
  isGuardian?: boolean;
}

export default function GuardianHeroStatusCard({ studentData, isGuardian = false }: GuardianHeroStatusCardProps) {
  const placement = studentData.placement;

  const getPlacementName = () => {
    if (!placement) return "Belum Ada Penempatan PKL";
    if (placement.placement_type === "School") return placement.school_name || "Sekolah (Internal)";
    if (placement.placement_type === "Entrepreneurship") return "Wirausaha (Mandiri)";
    return placement.company_name || "Perusahaan Mitra";
  };

  const getPlacementBranch = () => {
    if (!placement) return "-";
    if (placement.placement_type === "School") return "Internal Sekolah";
    return placement.branch_name || "-";
  };

  const translatePlacementType = (type?: string) => {
    if (!type) return "Belum Terplot";
    if (type === "Industry") return "Industri / Perusahaan Mitra";
    if (type === "School") return "Internal Sekolah";
    if (type === "Entrepreneurship") return "Mandiri / Wirausaha";
    return type;
  };

  return (
    <div className="rounded-lg border border-slate-200 border-l-4 border-l-teal-internity bg-white p-5 sm:p-6 shadow-xs transition-all hover:shadow-md/5 space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-internity">
              {isGuardian ? "Ringkasan Penempatan Anak" : "Ringkasan Penempatan Anda"}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-navy-internity">
            {studentData.student_name || "Siswa PKL"}
          </h2>
        </div>
        <div>
          {placement ? (
            <Badge variant="success" className="flex items-center gap-1.5 px-3 py-1 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Penempatan PKL Aktif
            </Badge>
          ) : (
            <Badge variant="neutral" className="flex items-center gap-1.5 px-3 py-1 text-xs">
              Belum Terplot Penempatan
            </Badge>
          )}
        </div>
      </div>

      {/* Info Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        <div className="flex items-start gap-3 bg-slate-50/50 p-3 rounded-md border border-slate-200/60">
          <Building2 className="h-5 w-5 text-teal-internity shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block">
              Lokasi / Instansi PKL
            </span>
            <span className="font-bold text-navy-internity text-sm block truncate">
              {getPlacementName()}
            </span>
            <span className="text-xs text-slate-500 block truncate">
              Cabang: {getPlacementBranch()}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-3 bg-slate-50/50 p-3 rounded-md border border-slate-200/60">
          <Calendar className="h-5 w-5 text-teal-internity shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block">
              Tipe & Periode Penempatan
            </span>
            <span className="font-bold text-navy-internity text-sm block truncate">
              {translatePlacementType(placement?.placement_type)}
            </span>
            <span className="text-xs text-slate-500 block font-mono">
              {placement?.start_date && placement?.end_date 
                ? `${placement.start_date} s/d ${placement.end_date}` 
                : "-"}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-3 bg-slate-50/50 p-3 rounded-md border border-slate-200/60">
          <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block">
              Rekapitulasi Jurnal Harian
            </span>
            <span className="font-bold text-navy-internity text-sm block">
              {studentData.journal_summary?.approved ?? 0} Disetujui
            </span>
            <span className="text-xs text-slate-500 block font-mono">
              Total dikirim: {studentData.journal_summary?.total_submitted ?? 0} Jurnal
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
