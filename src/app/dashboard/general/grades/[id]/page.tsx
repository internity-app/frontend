"use client";

import React, { use } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { useAuthStore } from "@/stores/useAuthStore";
import { useStudentCertificateDetailQuery } from "@/hooks/queries/useStudentCertificateQueries";
import { usePlacementDetailQuery } from "@/hooks/queries/usePlacementQueries";
import {
  useExportDocumentationsMutation,
  useExportStudentSummaryMutation,
} from "@/hooks/mutations/usePlacementMutations";
import { getStorageUrl, formatDate, formatDateTime, formatFileSize } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
  Award,
  Download,
  FileText,
  User,
  Building,
  Calendar,
  Star,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Loader2,
  GraduationCap,
  FileCheck,
} from "lucide-react";

export default function GradeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("certificates:read");

  const { data: certificate, isLoading: isLoadingCert, error } = useStudentCertificateDetailQuery(id);

  const placementId = certificate?.internship_placement_id || certificate?.internship_placement?.id || null;
  const { data: placement } = usePlacementDetailQuery(placementId, Boolean(placementId));

  const exportDocMutation = useExportDocumentationsMutation();
  const exportSummaryMutation = useExportStudentSummaryMutation();

  const handleExportDoc = async () => {
    if (!placementId) return;
    try {
      await exportDocMutation.mutateAsync({ internship_placement_id: placementId });
    } catch {
      toast.info("Belum ada berkas dokumentasi foto kegiatan PKL yang terunggah.");
    }
  };

  const handleExportSummary = async () => {
    const studentId = placement?.student_id || placement?.student?.id || certificate?.internship_placement?.student_id;
    if (!studentId) return;
    try {
      await exportSummaryMutation.mutateAsync(studentId);
    } catch {
      toast.info("Gagal mengekspor Laporan Nilai PDF.");
    }
  };

  const getPredicateBadge = (predicate?: string | null) => {
    if (!predicate) return <span className="text-xs text-text-muted font-mono">-</span>;
    const p = predicate.toUpperCase();
    if (p.includes("A") || p.includes("SANGAT BAIK") || p.includes("MEMUASKAN")) {
      return <Badge variant="success">{predicate}</Badge>;
    }
    if (p.includes("B") || p.includes("BAIK")) {
      return <Badge variant="info">{predicate}</Badge>;
    }
    if (p.includes("C") || p.includes("CUKUP")) {
      return <Badge variant="warning">{predicate}</Badge>;
    }
    return <Badge variant="neutral">{predicate}</Badge>;
  };

  const getStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">-</Badge>;
    if (status === "Active" || status === "Issued" || status === "Signed") {
      return <Badge variant="success">Aktif / Diterbitkan</Badge>;
    }
    if (status === "Revoked") {
      return <Badge variant="danger">Dicabut</Badge>;
    }
    return <Badge variant="warning">{status}</Badge>;
  };

  if (isLoadingCert) {
    return (
      <div className="space-y-6">
        <SubpageHeader
          title="Rincian Nilai & Sertifikat"
          subtitle="Memuat rincian sertifikat..."
          backUrl="/dashboard/general/grades"
          icon={Award}
        />
        <div className="flex flex-col items-center justify-center p-16 bg-white border border-border rounded-lg shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-teal mb-3" />
          <p className="text-sm font-medium text-text-muted">Memuat data nilai dan sertifikat...</p>
        </div>
      </div>
    );
  }

  if (error || !certificate) {
    return (
      <div className="space-y-6">
        <SubpageHeader
          title="Rincian Nilai & Sertifikat"
          subtitle="Data tidak ditemukan"
          backUrl="/dashboard/general/grades"
          icon={Award}
        />
        <div className="p-8 bg-white border border-border rounded-lg text-center shadow-sm">
          <Award className="h-12 w-12 text-danger mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-navy mb-1">Sertifikat Tidak Ditemukan</h3>
          <p className="text-sm text-text-muted max-w-md mx-auto mb-4">
            Data sertifikat tidak dapat dimuat atau Anda tidak memiliki akses untuk melihat sertifikat ini.
          </p>
          <Button variant="outline" onClick={() => window.history.back()}>
            Kembali
          </Button>
        </div>
      </div>
    );
  }

  const student = placement?.student || certificate.internship_placement?.student;
  const company = placement?.company || certificate.internship_placement?.company;
  const companyBranch = placement?.company_branch || certificate.internship_placement?.company_branch;
  const effectivePlacement = placement || certificate.internship_placement;

  const studentName = student?.user?.full_name || student?.full_name || "Siswa PKL";
  const studentNis = student?.student_number || "-";
  const classNameStr = student?.class?.name || "-";
  const majorNameStr = student?.class?.major?.name || "-";
  const companyNameStr = company?.name || "-";
  const companyBranchStr = companyBranch?.name || "";

  const filePath = certificate.file?.file_path;
  const downloadUrl = filePath ? getStorageUrl(filePath) : null;

  const studentIdForPdf = student?.id || placement?.student_id || certificate?.internship_placement?.student_id;
  const canExportPdf = Boolean(studentIdForPdf);
  const pdfButtonTooltip = canExportPdf
    ? "Unduh Rapor Hasil Nilai PDF"
    : "ID siswa tidak ditemukan untuk unduh PDF";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Rincian Nilai & Sertifikat PKL"
          subtitle={`Nomor Sertifikat: ${certificate.certificate_number || "Menunggu Penomoran"}`}
          backUrl="/dashboard/general/grades"
          icon={Award}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportDoc}
                disabled={exportDocMutation.isPending || !placementId}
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

              {downloadUrl && (
                <a href={downloadUrl} target="_blank" rel="noreferrer">
                  <Button variant="solid" size="sm">
                    <Download size={14} className="mr-1.5" />
                    Unduh Sertifikat PDF
                  </Button>
                </a>
              )}
            </div>
          }
        />

        {/* Score & Certificate Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Score Card (Redesigned White Standard Card) */}
          <div className="md:col-span-1 bg-white border border-border rounded-lg p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4 border-b border-border pb-3">
                <span className="text-xs font-bold text-navy uppercase tracking-wider flex items-center gap-1.5">
                  <Award size={16} className="text-teal" />
                  Nilai Akhir PKL
                </span>
                {getStatusBadge(certificate.status)}
              </div>

              <div className="my-4 text-center p-4 bg-bg rounded-lg border border-border">
                <span className="text-4xl font-extrabold text-navy font-mono tracking-tight block">
                  {certificate.final_score !== null && certificate.final_score !== undefined
                    ? Number(certificate.final_score).toFixed(1)
                    : "-"}
                </span>
                <span className="text-xs text-text-muted font-bold block mt-1">skala 0 - 100</span>
              </div>

              <div className="mt-4 flex items-center justify-between p-3 bg-bg rounded-lg border border-border">
                <div className="flex items-center gap-1.5 text-xs text-navy font-medium">
                  <Star size={16} className="text-amber fill-amber" />
                  <span>Predikat Kelulusan:</span>
                </div>
                <div>{getPredicateBadge(certificate.predicate)}</div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-border text-xs text-text-muted space-y-2">
              <div className="flex justify-between">
                <span>Tipe Sertifikat:</span>
                <span className="font-semibold text-navy">
                  {certificate.type === "Company" ? "Industri (DUDI)" : "Sekolah"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tanggal Terbit:</span>
                <span className="font-semibold text-navy font-mono">
                  {formatDate(certificate.issue_date || certificate.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Student & Placement Details */}
          <div className="md:col-span-2 bg-white border border-border rounded-lg p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-navy uppercase tracking-wider mb-4 flex items-center gap-2 border-b border-border pb-3">
                <GraduationCap size={18} className="text-teal" />
                Informasi Penempatan & Peserta Siswa
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-bg border border-border rounded-lg">
                  <div className="flex items-center gap-2 text-xs font-bold text-navy uppercase mb-1.5">
                    <User size={14} className="text-teal" />
                    Identitas Siswa
                  </div>
                  <p className="font-bold text-navy text-base">
                    {studentName}
                  </p>
                  <p className="text-xs text-text-muted font-mono mt-0.5">
                    NIS / NISN: {studentNis}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {classNameStr} {majorNameStr !== "-" ? `• ${majorNameStr}` : ""}
                  </p>
                </div>

                <div className="p-3.5 bg-bg border border-border rounded-lg">
                  <div className="flex items-center gap-2 text-xs font-bold text-navy uppercase mb-1.5">
                    <Building size={14} className="text-teal" />
                    Tempat Magang (DUDI)
                  </div>
                  <p className="font-bold text-navy text-base">
                    {companyNameStr}
                  </p>
                  {companyBranchStr && (
                    <p className="text-xs text-text-muted mt-0.5">
                      Cabang: {companyBranchStr}
                    </p>
                  )}
                </div>

                <div className="p-3.5 bg-bg border border-border rounded-lg sm:col-span-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-navy uppercase mb-1.5">
                    <Calendar size={14} className="text-teal" />
                    Periode Pelaksanaan PKL
                  </div>
                  <p className="font-bold text-navy text-sm font-mono">
                    {effectivePlacement?.start_date && effectivePlacement?.end_date
                      ? `${formatDate(effectivePlacement.start_date)} - ${formatDate(effectivePlacement.end_date)}`
                      : "-"}
                  </p>
                  {effectivePlacement?.actual_end_date && (
                    <p className="text-xs text-text-muted mt-1 font-mono">
                      Selesai Aktual: {formatDate(effectivePlacement.actual_end_date)}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted font-mono">
              <span>ID Penempatan: #{effectivePlacement?.id || certificate.internship_placement_id}</span>
              <span>ID Sertifikat: #{certificate.id}</span>
            </div>
          </div>
        </div>

        {/* Digital Signatures & Validation Status */}
        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <h3 className="text-sm font-bold text-navy uppercase tracking-wider mb-4 flex items-center gap-2">
            <ShieldCheck size={18} className="text-teal" />
            Tanda Tangan Digital & Verifikasi Resmi
          </h3>

          {certificate.digital_signatures && certificate.digital_signatures.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {certificate.digital_signatures.map((sig) => (
                <div
                  key={sig.id}
                  className="p-4 border border-emerald-100 bg-emerald-50/50 rounded-lg flex items-start gap-3"
                >
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-full shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-bold text-emerald-900 uppercase">Tanda Tangan Sah</p>
                    <p className="text-sm font-semibold text-navy truncate">
                      {sig.signer_name || `Penandatangan #${sig.id}`}
                    </p>
                    {sig.signer_nip && (
                      <p className="text-xs text-slate-600 font-mono">
                        NIP: {sig.signer_nip}
                      </p>
                    )}
                    {sig.provider && (
                      <p className="text-xs text-text-muted">
                        Provider: {sig.provider}
                      </p>
                    )}
                    {sig.signed_at && (
                      <p className="text-xs text-text-muted font-mono pt-1">
                        {formatDateTime(sig.signed_at)}
                      </p>
                    )}
                    {sig.signature_hash && (
                      <p className="text-[10px] text-text-muted font-mono truncate max-w-full" title={sig.signature_hash}>
                        Hash: {sig.signature_hash.substring(0, 16)}...
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4 bg-bg border border-border rounded-lg text-sm text-text-muted">
              <FileCheck size={20} className="text-teal shrink-0" />
              <span>
                Sertifikat ini terdaftar resmi dengan nomor{" "}
                <span className="font-mono font-bold text-navy">
                  {certificate.certificate_number || "-"}
                </span>{" "}
                dan terverifikasi pada sistem terpadu PKL.
              </span>
            </div>
          )}
        </div>

        {/* Certificate File Preview / Download Box */}
        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-teal/10 text-teal rounded-lg">
                <FileText size={24} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-navy">Dokumen Berkas Sertifikat (PDF)</h4>
                <p className="text-xs text-text-muted font-mono">
                  {certificate.file?.file_name || `CERT-${certificate.certificate_number || certificate.id}.pdf`}
                  {certificate.file?.file_size ? ` (${formatFileSize(certificate.file.file_size)})` : ""}
                </p>
              </div>
            </div>

            {downloadUrl ? (
              <div className="flex items-center gap-2">
                <a href={downloadUrl} target="_blank" rel="noreferrer">
                  <Button variant="outline" size="sm">
                    <ExternalLink size={14} className="mr-1.5" />
                    Buka Berkas
                  </Button>
                </a>
                <a href={downloadUrl} download>
                  <Button variant="solid" size="sm">
                    <Download size={14} className="mr-1.5" />
                    Unduh PDF
                  </Button>
                </a>
              </div>
            ) : (
              <Badge variant="neutral">File Belum Tersedia</Badge>
            )}
          </div>

          {/* Embedded PDF iframe preview */}
          {downloadUrl && (
            <div className="mt-6 border border-border rounded-lg overflow-hidden bg-bg">
              <div className="bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 flex justify-between items-center">
                <span>Pratinjau Dokumen Sertifikat</span>
                <span className="font-mono text-[11px] text-slate-500 truncate max-w-xs">{certificate.file?.file_name}</span>
              </div>
              <iframe
                src={downloadUrl}
                title="Pratinjau Sertifikat"
                className="w-full h-[600px] border-none bg-white"
              />
            </div>
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
