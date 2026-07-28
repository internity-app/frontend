import React from "react";
import { Certificate, Placement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { FileText, Trash2, Calendar } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface CompanyCertificatesTableComponentProps {
  certificates: Record<string, unknown>[];
  canDelete?: boolean;
  onDelete?: (id: number) => void;
}

export function CompanyCertificatesTableComponent({
  certificates,
  canDelete = false,
  onDelete,
}: CompanyCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa</TableHead>
          <TableHead>Jurusan</TableHead>
          <TableHead>Nomor Sertifikat</TableHead>
          <TableHead>Tanggal Terbit</TableHead>
          <TableHead>Dokumen</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {certificates.map((cert) => {
          const pDetail = cert.placement_detail as Placement | undefined;
          const pStudent = pDetail?.student;
          const certFile = cert.file as { url?: string } | undefined;

          return (
            <TableRow key={cert.id as number}>
              <TableCell>
                {pDetail ? (
                  <>
                    <p className="font-bold text-zinc-950">{pStudent?.full_name ?? "Siswa"}</p>
                    <p className="text-xs text-zinc-500 font-mono">NIS: {pStudent?.student_number ?? "-"}</p>
                  </>
                ) : (
                  <div className="text-xs text-zinc-400">Data Siswa Tidak Ditemukan</div>
                )}
              </TableCell>
              <TableCell>
                <p className="text-sm text-zinc-900 font-medium">
                  {pStudent?.class?.major?.name ?? pStudent?.major?.name ?? "-"}
                </p>
              </TableCell>
              <TableCell>
                <span className="font-mono text-xs md:text-sm bg-zinc-100 text-zinc-800 px-2 py-1 rounded">
                  {(cert.certificate_number as string) ?? "-"}
                </span>
              </TableCell>
              <TableCell className="text-zinc-600">
                <span className="flex items-center gap-1 text-xs md:text-sm">
                  <Calendar size={14} className="text-zinc-400" />
                  {(cert.issue_date as string) ?? "-"}
                </span>
              </TableCell>
              <TableCell>
                {certFile?.url && (
                  <a
                    href={certFile.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs md:text-sm text-emerald-700 hover:text-emerald-800 font-bold transition"
                  >
                    <FileText size={16} />
                    Lihat PDF
                  </a>
                )}
              </TableCell>
              <TableCell className="text-right">
                {onDelete && (
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(Number(cert.id))}
                      title="Hapus Sertifikat"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </PermissionGate>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
