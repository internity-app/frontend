"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { SchoolCertificate } from "@/types";
import { useSchoolCertificateDetailQuery } from "@/hooks/queries/useSchoolCertificateQueries";
import { getStorageUrl } from "@/lib/utils";
import {
  Award,
  Calendar,
  CheckCircle2,
  FileText,
  GraduationCap,
  Hash,
  Loader2,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";

interface SchoolCertificateDetailModalProps {
  certificateId: number | null;
  initialData?: SchoolCertificate | null;
  isOpen: boolean;
  onClose: () => void;
  onSign?: (id: number) => void;
  onDelete?: (cert: SchoolCertificate) => void;
  isSignPending?: boolean;
  canDelete?: boolean;
}

export function SchoolCertificateDetailModal({
  certificateId,
  initialData,
  isOpen,
  onClose,
  onSign,
  onDelete,
  isSignPending = false,
  canDelete = false,
}: SchoolCertificateDetailModalProps) {
  const { data: detailData, isLoading } = useSchoolCertificateDetailQuery(certificateId);

  const cert = detailData || initialData;

  if (!isOpen) return null;

  const student = cert?.internship_placement?.student || cert?.student;
  const studentName = student?.full_name || cert?.student_name || "Siswa PKL";
  const studentNis = student?.student_number || "-";
  const className = student?.class?.name || "-";
  const majorName = student?.class?.major?.name || "-";

  const isSigned =
    cert?.status === "Active" ||
    cert?.status === "Signed" ||
    Boolean(cert?.signature_path || cert?.signed_at || (cert?.digital_signatures && cert.digital_signatures.length > 0));

  const pdfUrl =
    cert?.pdf_path ||
    (typeof cert?.file === "object" && cert?.file ? cert.file.url : undefined);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Sertifikat Kelulusan" size="lg">
      {isLoading && !cert ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="animate-spin text-teal" />
          <span className="ml-2 text-xs text-text-muted">Memuat rincian sertifikat...</span>
        </div>
      ) : cert ? (
        <div className="space-y-5 pt-1">
          {/* Header Card */}
          <div className="p-4 rounded-sm bg-bg border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <User size={16} className="text-teal" />
                <h4 className="text-base font-bold text-navy">{studentName}</h4>
              </div>
              <p className="text-xs text-text-muted font-mono">NIS: {studentNis}</p>
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <GraduationCap size={14} />
                <span>{className}</span>
                <span>•</span>
                <span>{majorName}</span>
              </div>
            </div>
            <Badge variant={isSigned ? "success" : "warning"} className="shrink-0">
              {isSigned ? (
                <span className="flex items-center gap-1">
                  <CheckCircle2 size={12} /> Valid & TTD
                </span>
              ) : (
                "Draf (Menunggu Ttd)"
              )}
            </Badge>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-white rounded-sm border border-border space-y-1">
              <span className="text-text-muted flex items-center gap-1.5">
                <Hash size={13} className="text-text-muted" /> Nomor Sertifikat:
              </span>
              <span className="font-mono font-bold text-navy text-sm block">
                {cert.certificate_number || "Draf Belum Terbit"}
              </span>
            </div>

            <div className="p-3 bg-white rounded-sm border border-border space-y-1">
              <span className="text-text-muted flex items-center gap-1.5">
                <Calendar size={13} className="text-text-muted" /> Tanggal Diterbitkan:
              </span>
              <span className="font-bold text-navy text-sm block">
                {cert.issue_date
                  ? new Date(cert.issue_date).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : cert.created_at
                  ? new Date(cert.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "-"}
              </span>
            </div>

            <div className="p-3 bg-white rounded-sm border border-border space-y-1">
              <span className="text-text-muted flex items-center gap-1.5">
                <Award size={13} className="text-text-muted" /> Nilai Akhir:
              </span>
              <span className="font-bold text-navy text-sm block">
                {cert.final_score !== null && cert.final_score !== undefined
                  ? `${Number(cert.final_score).toFixed(2)} / 100`
                  : "-"}
              </span>
            </div>

            <div className="p-3 bg-white rounded-sm border border-border space-y-1">
              <span className="text-text-muted flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-text-muted" /> Predikat:
              </span>
              <span className="font-bold text-navy text-sm block">
                {cert.predicate || "-"}
              </span>
            </div>
          </div>

          {/* Digital Signatures Status */}
          {cert.digital_signatures && cert.digital_signatures.length > 0 && (
            <div className="p-3 bg-bg rounded-sm border border-border space-y-2">
              <span className="text-xs font-semibold text-navy flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-teal" /> Riwayat Tanda Tangan Digital:
              </span>
              <div className="space-y-1 text-xs">
                {cert.digital_signatures.map((sig) => (
                  <div
                    key={sig.id}
                    className="flex justify-between items-center bg-white p-2 rounded-sm border border-border"
                  >
                    <span className="text-text-muted font-mono">Otorisasi ID #{sig.id}</span>
                    <span className="font-medium text-navy">
                      {sig.created_at
                        ? new Date(sig.created_at).toLocaleString("id-ID")
                        : "Telah Ditandatangani"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Unsigned Action Banner */}
          {!isSigned && onSign && (
            <div className="p-4 rounded-sm bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5 text-amber-800 text-xs">
                <ShieldCheck size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-900">
                    Sertifikat Belum Memiliki Tanda Tangan Digital Kepala Sekolah
                  </p>
                  <p className="text-amber-700 leading-relaxed">
                    Lakukan otorisasi penandatanganan digital Kepala Sekolah untuk mengaktifkan berkas sertifikat ini secara legal.
                  </p>
                </div>
              </div>

              <Button
                variant="solid"
                onClick={() => onSign(cert.id)}
                disabled={isSignPending}
                isLoading={isSignPending}
                className="w-full flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck size={16} /> Tandatangani Sertifikat Sekarang
              </Button>
            </div>
          )}

          {/* PDF Download Button */}
          {pdfUrl && (
            <div className="pt-2">
              <a href={getStorageUrl(String(pdfUrl))} target="_blank" rel="noreferrer">
                <Button
                  variant="outline"
                  className="w-full flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileText size={16} /> Unduh & Lihat Berkas Sertifikat (PDF)
                </Button>
              </a>
            </div>
          )}

          {/* Footer Actions */}
          {canDelete && onDelete && (
            <div className="pt-3 border-t border-border flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(cert)}
                className="text-danger hover:bg-danger/10 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={14} /> Batalkan & Hapus Sertifikat
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
