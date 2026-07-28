import React from "react";
import { Certificate } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { ChevronRight } from "lucide-react";

interface SchoolCertificatesTableComponentProps {
  certificates: Certificate[];
  selectedCert: Certificate | null;
  onSelectCert: (cert: Certificate) => void;
  getPlacementInfo: (cert: Certificate) => { studentName: string; studentNumber: string; companyName: string };
}

export function SchoolCertificatesTableComponent({
  certificates,
  selectedCert,
  onSelectCert,
  getPlacementInfo,
}: SchoolCertificatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa & Kelas</TableHead>
          <TableHead>Nomor & Tanggal</TableHead>
          <TableHead>Skor & Predikat</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right"></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {certificates.map((cert: Certificate) => {
          const info = getPlacementInfo(cert);
          const isSelected = selectedCert?.id === cert.id;
          return (
            <TableRow
              key={cert.id}
              onClick={() => onSelectCert(cert)}
              className={`hover:bg-zinc-50/80 transition-all duration-200 cursor-pointer ${
                isSelected ? "bg-zinc-50 font-medium" : ""
              }`}
            >
              <TableCell>
                <p className="font-bold text-zinc-950">{info.studentName}</p>
                <p className="text-xs text-zinc-500">{info.studentNumber}</p>
              </TableCell>
              <TableCell>
                <p className="text-zinc-900 font-medium">{cert.certificate_number || "-"}</p>
                <p className="text-xs text-zinc-500">{cert.issue_date || "-"}</p>
              </TableCell>
              <TableCell>
                <p className="text-zinc-900 font-bold">
                  {cert.final_score ? Number(cert.final_score).toFixed(2) : "-"}
                </p>
                <p className="text-xs text-zinc-500">{cert.predicate || "-"}</p>
              </TableCell>
              <TableCell>
                <Badge variant={cert.status === "Active" ? "success" : "neutral"}>
                  {cert.status === "Active" ? "Aktif" : cert.status === "Draft" ? "Draf" : cert.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <ChevronRight className="h-5 w-5 text-zinc-400 inline" />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
