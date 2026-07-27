import React from "react";
import { Certificate } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Award, Eye, Download } from "lucide-react";
import { CERTIFICATE_STATUS_VARIANTS } from "@/constants";

interface SchoolCertificatesTableComponentProps {
  certificates: Certificate[];
  onDetail: (cert: Certificate) => void;
}

export function SchoolCertificatesTableComponent({
  certificates,
  onDetail,
}: SchoolCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nomor Sertifikat Sekolah</TableHead>
          <TableHead>Siswa Penerima</TableHead>
          <TableHead>Tanggal Penerbitan</TableHead>
          <TableHead>Status Sertifikat</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {certificates.map((cert) => (
          <TableRow key={cert.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>{cert.certificate_number || (cert as any).number || "-"}</span>
              </div>
            </TableCell>
            <TableCell>{(cert as any).student_name || (cert as any).placement?.student?.user?.name || "-"}</TableCell>
            <TableCell className="text-xs text-slate-500">{(cert as any).issued_at || (cert as any).created_at || "-"}</TableCell>
            <TableCell>
              <Badge variant={CERTIFICATE_STATUS_VARIANTS[(cert as any).status] === "error" ? "danger" : (CERTIFICATE_STATUS_VARIANTS[(cert as any).status] as any) || "neutral"}>
                {(cert as any).status || "Issued"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <Button variant="ghost" size="sm" onClick={() => onDetail(cert)}>
                <Eye className="w-4 h-4 text-slate-500 mr-1" />
                Detail
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
