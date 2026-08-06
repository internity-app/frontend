"use client";

import React from "react";
import { Certificate, InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, FileText, Trash2, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface CompanyCertificatesTableComponentProps {
  certificates: Certificate[];
  isLoading: boolean;
  canDelete?: boolean;
  onDelete?: (id: number) => void;
  onDetail?: (cert: Certificate) => void;
}

export function CompanyCertificatesTableComponent({
  certificates,
  isLoading,
  canDelete = false,
  onDelete,
  onDetail,
}: CompanyCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>SISWA & NIS</TableHead>
          <TableHead>JURUSAN & KELAS</TableHead>
          <TableHead>NOMOR & TANGGAL SERTIFIKAT</TableHead>
          <TableHead>STATUS DOKUMEN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Memuat daftar sertifikat perusahaan...
            </TableCell>
          </TableRow>
        ) : certificates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Belum ada sertifikat perusahaan yang diunggah.
            </TableCell>
          </TableRow>
        ) : (
          certificates.map((cert) => {
            const placement = cert.internship_placement as unknown as InternshipPlacement | undefined;
            const certRecord = cert as unknown as Record<string, unknown>;
            const placementDetail = certRecord.placement_detail as InternshipPlacement | undefined;

            const student = placement?.student || placementDetail?.student || (certRecord.student as Record<string, string>);
            const studentName = student?.full_name || certRecord.student_name || "Siswa PKL";
            const studentNis = student?.student_number || "-";
            const studentClass = student?.class as unknown as { name?: string; major?: { name?: string } } | undefined;
            const majorName = studentClass?.major?.name || studentClass?.name || "-";
            const fileUrl = cert.pdf_path || (cert.file as unknown as { url?: string })?.url;

            return (
              <TableRow key={cert.id}>
                <TableCell className="font-bold text-zinc-900">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-emerald-50 text-emerald-600 shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{String(studentName)}</span>
                      <span className="block text-xs font-mono font-normal text-zinc-500">
                        NIS: {String(studentNis)}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-zinc-700 font-medium">
                  {String(majorName)}
                </TableCell>
                <TableCell className="text-xs text-zinc-700">
                  <p className="font-mono font-bold text-zinc-900">{cert.certificate_number || "Nomor Belum Diatur"}</p>
                  <p className="text-xs text-zinc-500">{cert.issue_date || (cert.created_at ? new Date(cert.created_at).toLocaleDateString("id-ID") : "-")}</p>
                </TableCell>
                <TableCell className="text-xs">
                  {fileUrl ? (
                    <Badge variant="success" className="inline-flex items-center gap-1">
                      <CheckCircle2 size={12} /> Berkas Terunggah
                    </Badge>
                  ) : (
                    <Badge variant="neutral">Draf Sertifikat</Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex items-center justify-end gap-1.5">
                    {fileUrl && (
                      <a
                        href={String(fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button variant="outline" size="sm" className="flex items-center gap-1.5 cursor-pointer">
                          <FileText size={14} /> Lihat PDF
                        </Button>
                      </a>
                    )}
                    {onDetail && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDetail(cert)}
                        className="flex items-center gap-1.5 cursor-pointer"
                      >
                        Detail
                      </Button>
                    )}
                    {onDelete && (
                      <PermissionGate canAccess={canDelete}>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDelete(cert.id)}
                          title="Hapus Sertifikat"
                          className="text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </PermissionGate>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
