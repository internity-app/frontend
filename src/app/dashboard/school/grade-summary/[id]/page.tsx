"use client";

import { useParams } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { FileText, RefreshCw } from "lucide-react";
import { useAssessmentReportQuery } from '@/hooks/queries/school/reportsQueries';
import { usePlacementDetailQuery } from '@/hooks/queries/school/placementsQueries';
import Button from "@/components/ui/Button";
import { useExportStudentSummaryMutation } from '@/hooks/mutations/school/reportsMutations';
import { useExportDocumentationsMutation } from '@/hooks/mutations/school/reportsMutations';

export default function GradeSummaryDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("sidang-assessments:read");

  const { data: report, isLoading: isLoadingReport } = useAssessmentReportQuery(id, canRead);
  const { data: placementResult, isLoading: isLoadingPlacement } = usePlacementDetailQuery(id, canRead);

  const { mutate: exportDocs, isPending: isExportingDocs } = useExportDocumentationsMutation();
  const { mutate: exportStudentSummary, isPending: isExportingSummary } = useExportStudentSummaryMutation();

  const placement = placementResult;

  const schoolScore = report?.school_assessment?.total_score ?? null;
  const companyScore = report?.company_assessment?.total_score ?? null;
  
  let finalScore = report?.final_score !== undefined ? report.final_score : null;
  if (finalScore === null && schoolScore !== null && companyScore !== null) {
      finalScore = Number(((schoolScore + companyScore) / 2).toFixed(2));
  }
  
  const predicate = report?.predicate || (finalScore ? (finalScore >= 90 ? "Sangat Baik (A)" : finalScore >= 80 ? "Baik (B)" : finalScore >= 70 ? "Cukup (C)" : "Kurang (D)") : "-");



  if (isLoadingReport || isLoadingPlacement) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={24} className="text-slate-500 animate-spin" />
      </div>
    );
  }

  if (!placement) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <p className="text-slate-500">Gagal memuat data rekapitulasi nilai atau data tidak ditemukan.</p>
        <Button variant="outline" onClick={() => window.location.reload()} className="flex items-center gap-2">
          <RefreshCw size={14} />
          Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/school/grade-summary">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Rincian Nilai Siswa"
          subtitle="Detail penilaian dari sekolah dan perusahaan untuk siswa ini."
          icon={FileText}
          backUrl="/dashboard/school/grade-summary"
          action={
            placement && (
              <div className="flex gap-2 w-full sm:w-auto">
                <PermissionGate canAccess={hasPermission("placements:export")}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportDocs({ params: { internship_placement_id: Number(id) } })}
                    disabled={isExportingDocs}
                  >
                    Dokumentasi (ZIP)
                  </Button>
                </PermissionGate>
                <PermissionGate canAccess={hasPermission("sidang-assessments:read")}>
                  <Button
                    variant="teal-internity"
                    size="sm"
                    onClick={() => exportStudentSummary(Number(placement?.student?.id))}
                    disabled={isExportingSummary || !placement?.student?.id}
                  >
                    Laporan Nilai (PDF)
                  </Button>
                </PermissionGate>
              </div>
            )
          }
        />

        <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Informasi Siswa</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500">Nama Siswa</p>
                  <p className="font-medium text-navy-internity text-base">{placement?.student?.full_name || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">NIS</p>
                  <p className="font-mono text-navy-internity">{placement?.student?.student_number || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kelas / Jurusan</p>
                  <p className="font-medium text-navy-internity">{placement?.student?.class?.name || "-"} / {placement?.student?.class?.major?.name || "-"}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Informasi Penempatan</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500">Perusahaan Mitra</p>
                  <p className="font-medium text-navy-internity text-base">{placement?.company?.name || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Periode PKL</p>
                  <p className="font-medium text-navy-internity">
                    {placement?.start_date || "?"} s.d. {placement?.actual_end_date || placement?.end_date || "?"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <p className="font-medium text-navy-internity">{placement?.status || "-"}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-8">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-6">Rekapitulasi Nilai Akhir</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-50/50 p-4 rounded-lg border border-slate-200 text-center">
                <p className="text-xs text-slate-500 mb-1">Nilai Industri</p>
                <p className="text-3xl font-bold text-blue-700">{companyScore !== null ? Number(companyScore).toFixed(2) : "-"}</p>
              </div>
              <div className="bg-slate-50/50 p-4 rounded-lg border border-slate-200 text-center">
                <p className="text-xs text-slate-500 mb-1">Nilai Sekolah</p>
                <p className="text-3xl font-bold text-teal-internity">{schoolScore !== null ? Number(schoolScore).toFixed(2) : "-"}</p>
              </div>
              <div className="bg-blue-700/5 p-4 rounded-lg border border-blue-700/20 text-center">
                <p className="text-xs text-blue-700/80 mb-1 font-medium">NILAI AKHIR</p>
                <p className="text-3xl font-bold text-blue-700">{finalScore !== null ? Number(finalScore).toFixed(2) : "-"}</p>
              </div>
              <div className="bg-teal-internity/5 p-4 rounded-lg border border-teal-internity/20 text-center">
                <p className="text-xs text-teal-internity/80 mb-1 font-medium">PREDIKAT</p>
                <p className="text-2xl font-bold text-teal-internity flex items-center justify-center h-9">{predicate}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
