"use client";

import React from "react";
import { AxiosError } from "axios";
import { CompanyCertificate, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye, Trash2, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { getStorageUrl, formatDate } from "@/lib/utils";
import FileViewer from "@/components/ui/FileViewer";

interface CompanyCertificatesTableComponentProps {
  certificates: CompanyCertificate[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canDelete?: boolean;
  onDelete?: (id: number) => void;
  onDetail?: (cert: CompanyCertificate) => void;
}

export function CompanyCertificatesTableComponent({
  certificates,
  isLoading,
  error,
  canDelete = false,
  onDelete,
  onDetail,
}: CompanyCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">SISWA & NIS</TableHead>
          <TableHead className="w-auto">JURUSAN & KELAS</TableHead>
          <TableHead className="w-auto">NOMOR & TANGGAL SERTIFIKAT</TableHead>
          <TableHead className="w-auto">STATUS DOKUMEN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-text-muted text-xs">
              Memuat daftar sertifikat perusahaan...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : certificates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-text-muted text-xs">
              Belum ada sertifikat perusahaan yang diunggah.
            </TableCell>
          </TableRow>
        ) : (
          certificates.map((cert) => {
            const placement = cert.internship_placement;
            const student = placement?.student;
            const studentName = student?.user?.full_name || "Siswa PKL";
            const studentNis = student?.student_number || "-";
            const classNameStr = student?.class?.name || "";
            const majorNameStr = student?.class?.major?.name || "-";
            const filePath = cert.file?.file_path;
            const fileUrl = filePath ? getStorageUrl(filePath) : null;

            return (
              <TableRow key={cert.id}>
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{studentName}</span>
                      <span className="block text-xs font-mono font-normal text-slate-500">
                        NIS: {studentNis}
                      </span>
                      {classNameStr && classNameStr !== "-" && (
                        <span className="block text-xs font-normal text-slate-500">
                          Kelas: {classNameStr}
                        </span>
                      )}
                      {majorNameStr && majorNameStr !== "-" && (
                        <span className="block text-xs font-normal text-slate-500">
                          Jurusan: {majorNameStr}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-navy-internity font-medium">
                  <div>
                    <span>{majorNameStr}</span>
                    {classNameStr && (
                      <span className="block text-slate-500 text-[11px] font-mono">
                        {classNameStr}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-navy-internity">
                  <p className="font-mono font-bold text-navy-internity">{cert.certificate_number || "Belum Diatur"}</p>
                  <p className="text-slate-500">{formatDate(cert.issue_date || cert.created_at)}</p>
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
                      <FileViewer
                        fileUrl={fileUrl}
                        fileName={`Sertifikat_${studentName.replace(/\s+/g, "_")}.pdf`}
                        mimeType="application/pdf"
                        variant="icon-link"
                      />
                    )}
                    {onDetail && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDetail(cert)}
                        title="Lihat Detail"
                      >
                        <Eye size={14} className="text-blue-700" />
                      </Button>
                    )}
                    {onDelete && (
                      <PermissionGate canAccess={canDelete}>
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => onDelete(cert.id)}
                          title="Hapus Sertifikat"
                        >
                          <Trash2 size={13} />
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
