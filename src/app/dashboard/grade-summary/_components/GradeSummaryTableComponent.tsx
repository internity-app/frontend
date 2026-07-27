import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";

interface GradeSummaryTableComponentProps {
  grades: any[];
}

export function GradeSummaryTableComponent({
  grades,
}: GradeSummaryTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Siswa</TableHead>
          <TableHead>Perusahaan PKL</TableHead>
          <TableHead>Nilai Industri (DUDI)</TableHead>
          <TableHead>Nilai Sekolah (Guru)</TableHead>
          <TableHead>Nilai Akhir (Kombinasi)</TableHead>
          <TableHead>Predikat</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {grades.map((item, idx) => (
          <TableRow key={idx}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">{item.student_name || item.name || "-"}</TableCell>
            <TableCell>{item.company_name || "-"}</TableCell>
            <TableCell className="font-medium text-blue-600">{item.industry_score || item.nilai_dudi || 0}</TableCell>
            <TableCell className="font-medium text-emerald-600">{item.school_score || item.nilai_sekolah || 0}</TableCell>
            <TableCell className="font-bold text-slate-900 dark:text-slate-100">{item.final_score || item.nilai_akhir || 0}</TableCell>
            <TableCell>
              <Badge variant={(item.final_score || 0) >= 75 ? "success" : "danger"}>
                {item.predicate || (item.final_score >= 85 ? "Sangat Baik (A)" : item.final_score >= 75 ? "Baik (B)" : "Cukup (C)")}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
