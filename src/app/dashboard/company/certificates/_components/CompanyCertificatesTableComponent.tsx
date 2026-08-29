"use client";

import { AxiosError } from "axios";
import { CompanyCertificate, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye, Trash2, CheckCircle2, Download } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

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
            <TableCell colSpan={5} className="text-center py-8 text-danger text-xs font-medium">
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
            const studentName = placement?.student?.user?.full_name ?? "Siswa PKL";
            const studentNis = placement?.student?.student_number ?? "-";
            const studentClass = placement?.student?.class;
            const majorName = studentClass?.major?.name ?? "-";
            const fileUrl = typeof cert.file === "object" ? cert.file?.url : null;

            return (
              <TableRow key={cert.id}>
                <TableCell className="font-bold text-navy">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal/10 text-teal shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{studentName}</span>
                      <span className="block text-xs font-mono font-normal text-text-muted">
                        NIS: {studentNis}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-navy font-medium">
                  {majorName}
                </TableCell>
                <TableCell className="text-xs text-navy">
                  <p className="font-mono font-bold text-navy">{cert.certificate_number ?? "Nomor Belum Diatur"}</p>
                  <p className="text-xs text-text-muted">{cert.issue_date ?? (cert.created_at ? new Date(cert.created_at).toLocaleDateString("id-ID") : "-")}</p>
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
                        <Button variant="outline" size="icon-sm" title="Unduh / Lihat Sertifikat">
                          <Download size={13} className="text-teal" />
                        </Button>
                      </a>
                    )}
                    {onDetail && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDetail(cert)}
                        title="Lihat Detail"
                      >
                        <Eye size={14} className="text-blue" />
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
