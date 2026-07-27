import React from "react";
import { Certificate } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Eye, Download, Award } from "lucide-react";
import { CERTIFICATE_STATUS_VARIANTS } from "@/constants";

interface CompanyCertificatesTableComponentProps {
  certificates: Certificate[];
  onDetail: (cert: Certificate) => void;
}

export function CompanyCertificatesTableComponent({
  certificates,
  onDetail,
}: CompanyCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nomor Sertifikat</TableHead>
          <TableHead>Siswa Penerima</TableHead>
          <TableHead>Tanggal Terbit</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {certificates.map((cert) => {
          const rec = (cert as unknown) as Record<string, unknown>;
          const placementObj = rec.placement as Record<string, unknown> | undefined;
          const studentObj = (placementObj?.student || rec.student) as Record<string, unknown> | undefined;
          const userObj = studentObj?.user as Record<string, unknown> | undefined;

          const certNum = cert.certificate_number || (rec.number as string) || "-";
          const studentName = (rec.student_name as string) || (studentObj?.full_name as string) || (userObj?.name as string) || (userObj?.full_name as string) || "-";
          const issuedAt = (rec.issued_at as string) || (rec.created_at as string) || "-";
          const statusStr = (rec.status as string) || "Issued";
          const variantMapped = CERTIFICATE_STATUS_VARIANTS[statusStr];
          const badgeVariant = variantMapped === "error" ? "danger" : (variantMapped === "success" ? "success" : "neutral");

          return (
            <TableRow key={cert.id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span>{certNum}</span>
                </div>
              </TableCell>
              <TableCell>{studentName}</TableCell>
              <TableCell className="text-xs text-slate-500">{issuedAt}</TableCell>
              <TableCell>
                <Badge variant={badgeVariant}>
                  {statusStr}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" onClick={() => onDetail(cert)}>
                  <Eye className="w-4 h-4 text-slate-500 mr-1" />
                  Detail
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
