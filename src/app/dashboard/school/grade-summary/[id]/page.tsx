"use client";

import { useParams } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { FileText, RefreshCw, Download, Loader2 } from "lucide-react";
import { useAssessmentReportQuery } from "@/hooks/queries/useGradeSummaryQueries";
import { usePlacementDetailQuery } from "@/hooks/queries/usePlacementQueries";
import { useExportDocumentationsMutation, useExportStudentSummaryMutation } from "@/hooks/mutations/usePlacementMutations";
import Button from "@/components/ui/Button";
import { toast } from "@/lib/toast";

export default function GradeSummaryDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("final-scores:read");

  const { data: report, isLoading: isLoadingReport } = useAssessmentReportQuery(id, canRead);
  const { data: placementResult, isLoading: isLoadingPlacement } = usePlacementDetailQuery(id, canRead);

  const exportDocMutation = useExportDocumentationsMutation();
  const exportSummaryMutation = useExportStudentSummaryMutation();

  const placement = placementResult;

  const schoolScore = report?.school_assessment?.total_score ?? null;
  const companyScore = report?.company_assessment?.total_score ?? null;
  
  let finalScore = report?.final_score !== undefined ? report.final_score : null;
  if (finalScore === null && schoolScore !== null && companyScore !== null) {
      finalScore = Number(((schoolScore + companyScore) / 2).toFixed(2));
  }
  
  const predicate = report?.predicate || (finalScore ? (finalScore >= 90 ? "Sangat Baik (A)" : finalScore >= 80 ? "Baik (B)" : finalScore >= 70 ? "Cukup (C)" : "Kurang (D)") : "-");

  const handleExportDoc = async () => {
    if (!placement?.id) return;
    try {
      await exportDocMutation.mutateAsync({ internship_placement_id: placement.id });
    } catch {
      toast.info("Belum ada berkas dokumentasi foto kegiatan PKL yang terunggah untuk siswa ini.");
    }
  };

  const studentId = placement?.student_id || placement?.student?.id;

  const handleExportSummary = async () => {
    if (!studentId) {
      toast.error("ID siswa tidak ditemukan.");
      return;
    }
    try {
      await exportSummaryMutation.mutateAsync(studentId);
    } catch {
      toast.info("Gagal mengekspor Laporan Nilai PDF.");
    }
  };

  if (isLoadingReport || isLoadingPlacement) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={24} className="text-text-muted animate-spin" />
      </div>
    );
  }

  if (!placement) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <p className="text-text-muted">Gagal memuat data rekapitulasi nilai atau data tidak ditemukan.</p>
        <Button variant="outline" onClick={() => window.location.reload()} className="flex items-center gap-2">
          <RefreshCw size={14} />
          Coba Lagi
        </Button>
      </div>
    );
  }

  const canExportPdf = Boolean(studentId);
  const pdfButtonTooltip = canExportPdf
    ? "Unduh Rapor Hasil Nilai PDF"
    : "ID siswa tidak ditemukan untuk unduh PDF";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/school/grade-summary">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Rincian Nilai Siswa"
          subtitle="Detail penilaian dari sekolah dan perusahaan untuk siswa ini."
          icon={FileText}
          backUrl="/dashboard/school/grade-summary"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportDoc}
                disabled={exportDocMutation.isPending || !placement}
                className="flex items-center gap-1.5 cursor-pointer"
                title="Unduh Paket Foto Dokumentasi Kegiatan PKL (ZIP)"
              >
                {exportDocMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                Dokumentasi (ZIP)
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportSummary}
                disabled={exportSummaryMutation.isPending || !canExportPdf}
                className="flex items-center gap-1.5 cursor-pointer"
                title={pdfButtonTooltip}
              >
                {exportSummaryMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                Laporan Nilai (PDF)
              </Button>
            </div>
          }
        />

        <div className="bg-white border border-border rounded-lg shadow-sm p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider">Informasi Siswa</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-text-muted">Nama Siswa</p>
                  <p className="font-medium text-navy text-base">{placement?.student?.full_name || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">NIS</p>
                  <p className="font-mono text-navy">{placement?.student?.student_number || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Kelas / Jurusan</p>
                  <p className="font-medium text-navy">{placement?.student?.class?.name || "-"} / {placement?.student?.class?.major?.name || "-"}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider">Informasi Penempatan</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-text-muted">Perusahaan Mitra</p>
                  <p className="font-medium text-navy text-base">{placement?.company?.name || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Periode PKL</p>
                  <p className="font-medium text-navy">
                    {placement?.start_date || "?"} s.d. {placement?.actual_end_date || placement?.end_date || "?"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Status</p>
                  <p className="font-medium text-navy">{placement?.status || "-"}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-8">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-6">Rekapitulasi Nilai Akhir</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-bg/50 p-4 rounded-lg border border-border text-center">
                <p className="text-xs text-text-muted mb-1">Nilai Industri</p>
                <p className="text-3xl font-bold text-blue">{companyScore !== null ? Number(companyScore).toFixed(2) : "-"}</p>
              </div>
              <div className="bg-bg/50 p-4 rounded-lg border border-border text-center">
                <p className="text-xs text-text-muted mb-1">Nilai Sekolah</p>
                <p className="text-3xl font-bold text-teal">{schoolScore !== null ? Number(schoolScore).toFixed(2) : "-"}</p>
              </div>
              <div className="bg-blue/5 p-4 rounded-lg border border-blue/20 text-center">
                <p className="text-xs text-blue/80 mb-1 font-medium">NILAI AKHIR</p>
                <p className="text-3xl font-bold text-blue">{finalScore !== null ? Number(finalScore).toFixed(2) : "-"}</p>
              </div>
              <div className="bg-teal/5 p-4 rounded-lg border border-teal/20 text-center">
                <p className="text-xs text-teal/80 mb-1 font-medium">PREDIKAT</p>
                <p className="text-2xl font-bold text-teal flex items-center justify-center h-9">{predicate}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
