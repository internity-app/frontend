"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { SchoolCertificate } from "@/types";
import { useSchoolCertificateDetailQuery } from '@/hooks/queries/school/certificatesQueries';
import { getStorageUrl, formatDate, formatDateTime } from "@/lib/utils";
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
  ExternalLink,
  Download,
  Building2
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

  if (!isOpen) return null;

  const cert = detailData || initialData;
  const placement = initialData?.internship_placement || detailData?.internship_placement;
  const student = placement?.student;

  const studentName = student?.user?.full_name || "Siswa PKL";
  const studentNis = student?.student_number || "-";
  const classNameStr = student?.class?.name || "-";
  const majorNameStr = student?.class?.major?.name || "-";

  const isSigned = cert?.status === "Active" || cert?.status === "Signed" || cert?.status === "Issued";
  const filePath = cert?.file?.file_path || initialData?.file?.file_path;
  const pdfUrl = filePath ? getStorageUrl(filePath) : null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Rincian Sertifikat Kelulusan Sekolah" size="lg">
      {isLoading && !cert ? (
        <div className="flex flex-col items-center justify-center py-12 space-y-2">
          <Loader2 size={28} className="animate-spin text-teal-internity" />
          <span className="text-xs text-slate-500">Memuat rincian sertifikat...</span>
        </div>
      ) : cert ? (
        <div className="space-y-5 pt-1">
          {/* Header Card */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <User size={16} className="text-teal-internity" />
                <h4 className="text-base font-bold text-navy-internity">{studentName}</h4>
              </div>
              <p className="text-xs text-slate-500 font-mono">NIS: {studentNis}</p>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <GraduationCap size={14} />
                <span>{classNameStr}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Building2 size={14} />
                <span>{majorNameStr}</span>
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
            <div className="p-3 bg-white rounded-md border border-slate-200 space-y-1">
              <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                <Hash size={13} className="text-slate-500" /> Nomor Sertifikat:
              </span>
              <span className="font-mono font-bold text-navy-internity text-sm block">
                {cert.certificate_number || "Draf Belum Terbit"}
              </span>
            </div>

            <div className="p-3 bg-white rounded-md border border-slate-200 space-y-1">
              <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                <Calendar size={13} className="text-slate-500" /> Tanggal Diterbitkan:
              </span>
              <span className="font-bold text-navy-internity text-sm block">
                {formatDate(cert.issue_date || cert.created_at)}
              </span>
            </div>

            <div className="p-3 bg-white rounded-md border border-slate-200 space-y-1">
              <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                <Award size={13} className="text-slate-500" /> Nilai Akhir PKL:
              </span>
              <span className="font-bold text-navy-internity text-sm block">
                {cert.final_score !== null && cert.final_score !== undefined
                  ? `${Number(cert.final_score).toFixed(1)} / 100`
                  : "-"}
              </span>
            </div>

            <div className="p-3 bg-white rounded-md border border-slate-200 space-y-1">
              <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                <ShieldCheck size={13} className="text-slate-500" /> Predikat Kelulusan:
              </span>
              <span className="font-bold text-navy-internity text-sm block">
                {cert.predicate || "-"}
              </span>
            </div>
          </div>

          {/* Digital Signatures Status */}
          {cert.digital_signatures && cert.digital_signatures.length > 0 ? (
            <div className="p-3 bg-slate-50 rounded-md border border-slate-200 space-y-2">
              <span className="text-xs font-semibold text-navy-internity flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-teal-internity" /> Riwayat Tanda Tangan Digital:
              </span>
              <div className="space-y-1.5 text-xs">
                {cert.digital_signatures.map((sig) => (
                  <div
                    key={sig.id}
                    className="p-3 bg-white rounded-md border border-emerald-100 flex items-start gap-2.5"
                  >
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-bold text-navy-internity">{sig.signer_name || `Penandatangan #${sig.id}`}</p>
                      {sig.signer_nip && <p className="text-slate-500 font-mono">NIP: {sig.signer_nip}</p>}
                      {sig.provider && <p className="text-slate-500">Provider: {sig.provider}</p>}
                      {sig.signed_at && <p className="text-slate-500 font-mono">{formatDateTime(sig.signed_at)}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Unsigned Action Banner */}
          {!isSigned && onSign && (
            <div className="p-4 rounded-md bg-amber-50 border border-amber-200 space-y-3">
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
                variant="teal-internity"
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
          {pdfUrl ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-internity/10 text-teal-internity rounded-md">
                  <FileText size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-navy-internity">
                    {cert.file?.file_name || "Sertifikat_Sekolah.pdf"}
                  </p>
                  <p className="text-[11px] text-slate-500">Berkas resmi PDF terunggah</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href={pdfUrl} target="_blank" rel="noreferrer">
                  <Button variant="outline" size="sm">
                    <ExternalLink size={13} className="mr-1" /> Buka
                  </Button>
                </a>
                <a href={pdfUrl} download>
                  <Button variant="teal-internity" size="sm">
                    <Download size={13} className="mr-1" /> Unduh
                  </Button>
                </a>
              </div>
            </div>
          ) : null}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={onClose}>
              Tutup
            </Button>

            {canDelete && onDelete && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onDelete(cert);
                  onClose();
                }}
                className="text-red-600 hover:bg-red-600/10 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={14} /> Batalkan & Hapus Sertifikat
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
