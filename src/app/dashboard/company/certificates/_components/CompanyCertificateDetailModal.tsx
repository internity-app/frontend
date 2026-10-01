"use client";

import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PermissionGate from "@/components/auth/PermissionGate";
import { Loader2, FileText, Trash2, User, Building, ExternalLink, Download } from "lucide-react";
import { CompanyCertificate } from "@/types";
import { useCompanyCertificateDetailQuery } from "@/hooks/queries/company/certificatesQueries";
import { getStorageUrl, formatDate } from "@/lib/utils";

interface CompanyCertificateDetailModalProps {
  certificateId: number | null;
  certificateFromList?: CompanyCertificate | null;
  onClose: () => void;
  onDelete?: (cert: CompanyCertificate) => void;
  canDelete?: boolean;
}

export function CompanyCertificateDetailModal({
  certificateId,
  certificateFromList,
  onClose,
  onDelete,
  canDelete = false,
}: CompanyCertificateDetailModalProps) {
  const isOpen = Boolean(certificateId);

  const { data: certDetail, isLoading } = useCompanyCertificateDetailQuery(
    certificateId,
    isOpen
  );

  const cert = certDetail || certificateFromList;
  const placement = certificateFromList?.internship_placement || certDetail?.internship_placement;
  const student = placement?.student;
  const company = placement?.company;

  const studentName = student?.user?.full_name || "Siswa PKL";
  const studentNis = student?.student_number || "-";
  const classNameStr = student?.class?.name || "-";
  const majorNameStr = student?.class?.major?.name || "-";
  const companyNameStr = company?.name || "-";

  const filePath = cert?.file?.file_path || certificateFromList?.file?.file_path;
  const fileUrl = filePath ? getStorageUrl(filePath) : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rincian Sertifikat Industri"
      size="lg"
    >
      {isLoading && !cert ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-3">
          <Loader2 className="h-7 w-7 text-teal animate-spin" />
          <p className="text-xs text-text-muted">Memuat rincian sertifikat...</p>
        </div>
      ) : cert ? (
        <div className="space-y-5 pt-1">
          {/* Header Card */}
          <div className="p-4 rounded-lg bg-teal/10 border border-teal/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-navy">{studentName}</h4>
              <p className="text-xs text-text-muted font-mono mt-0.5">
                Nomor: {cert.certificate_number || "Belum Diatur"}
              </p>
            </div>
            <div>
              <Badge variant={cert.status === "Active" ? "success" : "neutral"}>
                {cert.status === "Active" ? "Aktif / Diterbitkan" : cert.status || "Draf"}
              </Badge>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-bg rounded-lg border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-navy text-xs uppercase tracking-wider mb-1">
                <User size={14} className="text-teal" />
                Informasi Siswa
              </div>
              <p className="font-bold text-navy text-sm">{studentName}</p>
              <p className="text-text-muted font-mono">NIS: {studentNis}</p>
              <p className="text-slate-600">
                {classNameStr}
              </p>
              <p className="text-slate-600">
                {majorNameStr}
              </p>
            </div>

            <div className="p-3.5 bg-bg rounded-lg border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-navy text-xs uppercase tracking-wider mb-1">
                <Building size={14} className="text-teal" />
                Perusahaan (DUDI)
              </div>
              <p className="font-bold text-navy text-sm">{companyNameStr}</p>
              {placement?.start_date && placement?.end_date && (
                <p className="text-text-muted font-mono pt-1">
                  Periode: {formatDate(placement.start_date)} - {formatDate(placement.end_date)}
                </p>
              )}
            </div>
          </div>

          {/* Metrics summary */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-bg rounded-lg border border-slate-200">
              <span className="text-text-muted block">Tanggal Terbit:</span>
              <span className="font-bold text-navy">
                {formatDate(cert.issue_date || cert.created_at)}
              </span>
            </div>
            <div className="p-3 bg-bg rounded-lg border border-slate-200">
              <span className="text-text-muted block">Nilai Akhir / Predikat:</span>
              <span className="font-bold text-teal">
                {cert.final_score !== null && cert.final_score !== undefined
                  ? Number(cert.final_score).toFixed(1)
                  : "-"}
                {cert.predicate ? ` (${cert.predicate})` : ""}
              </span>
            </div>
          </div>

          {/* File Card */}
          {fileUrl ? (
            <div className="p-4 bg-bg border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal/10 text-teal rounded-md">
                  <FileText size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-navy">
                    {cert.file?.file_name || "Sertifikat_Industri.pdf"}
                  </p>
                  <p className="text-[11px] text-text-muted">Berkas resmi PDF terunggah</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href={fileUrl} target="_blank" rel="noreferrer">
                  <Button variant="outline" size="sm">
                    <ExternalLink size={13} className="mr-1" /> Buka
                  </Button>
                </a>
                <a href={fileUrl} download>
                  <Button variant="teal-internity" size="sm">
                    <Download size={13} className="mr-1" /> Unduh
                  </Button>
                </a>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-bg border border-dashed border-slate-200 rounded-lg text-center text-xs text-text-muted">
              Tidak ada berkas sertifikat PDF yang terlampir.
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={onClose}>
              Tutup
            </Button>

            {canDelete && onDelete && (
              <PermissionGate canAccess={canDelete}>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    onDelete(cert);
                    onClose();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <Trash2 size={14} /> Hapus Sertifikat
                </Button>
              </PermissionGate>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-10 text-text-muted text-sm">
          Data sertifikat tidak ditemukan.
        </div>
      )}
    </Modal>
  );
}
