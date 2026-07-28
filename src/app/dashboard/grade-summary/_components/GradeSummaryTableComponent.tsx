import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";

export interface GradeSummaryItem {
  id: number;
  studentName: string;
  studentNumber: string;
  className: string;
  majorName: string;
  majorId: string;
  classId: string;
  companyName: string;
  schoolScore: number | null;
  companyScore: number | null;
  finalScore: number | null;
  predicate: string;
  status?: string;
}

interface GradeSummaryTableComponentProps {
  grades: GradeSummaryItem[];
}

export function GradeSummaryTableComponent({
  grades,
}: GradeSummaryTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center">NO</TableHead>
          <TableHead>SISWA</TableHead>
          <TableHead>JURUSAN & KELAS</TableHead>
          <TableHead>PERUSAHAAN MITRA</TableHead>
          <TableHead className="text-center">NILAI INDUSTRI</TableHead>
          <TableHead className="text-center">NILAI SEKOLAH</TableHead>
          <TableHead className="text-center">NILAI AKHIR</TableHead>
          <TableHead className="text-center">PREDIKAT</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {grades.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-10 text-zinc-400">
              Tidak ada data rekap nilai yang sesuai filter.
            </TableCell>
          </TableRow>
        ) : (
          grades.map((item, idx) => (
            <TableRow key={item.id || idx}>
              <TableCell className="font-semibold text-zinc-400 text-center">{idx + 1}</TableCell>
              <TableCell>
                <p className="font-bold text-zinc-950">{item.studentName}</p>
                <p className="text-xs text-zinc-500">{item.studentNumber}</p>
              </TableCell>
              <TableCell>
                <p className="font-medium text-zinc-900">{item.className}</p>
                <p className="text-xs text-zinc-500">{item.majorName}</p>
              </TableCell>
              <TableCell className="text-zinc-900 font-medium">
                {item.companyName}
              </TableCell>
              <TableCell className="text-center font-bold text-blue-600">
                {item.companyScore !== null ? item.companyScore.toFixed(2) : "-"}
              </TableCell>
              <TableCell className="text-center font-bold text-emerald-600">
                {item.schoolScore !== null ? item.schoolScore.toFixed(2) : "-"}
              </TableCell>
              <TableCell className="text-center font-extrabold text-zinc-950">
                {item.finalScore !== null ? (
                  <span className="bg-zinc-100 px-2.5 py-1 rounded-lg border border-zinc-200">
                    {item.finalScore.toFixed(2)}
                  </span>
                ) : (
                  "-"
                )}
              </TableCell>
              <TableCell className="text-center">
                {item.finalScore !== null ? (
                  item.predicate.includes("Sangat Baik") ? (
                    <Badge variant="success">{item.predicate}</Badge>
                  ) : item.predicate.includes("Baik") ? (
                    <Badge variant="neutral">{item.predicate}</Badge>
                  ) : (
                    <Badge variant="warning">{item.predicate}</Badge>
                  )
                ) : (
                  <Badge variant="neutral">Belum Dinilai</Badge>
                )}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
