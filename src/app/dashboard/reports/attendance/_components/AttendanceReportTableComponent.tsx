import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";

interface AttendanceReportTableComponentProps {
  reports: any[];
}

export function AttendanceReportTableComponent({
  reports,
}: AttendanceReportTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Siswa</TableHead>
          <TableHead>Perusahaan PKL</TableHead>
          <TableHead>Hadir</TableHead>
          <TableHead>Izin / Sakit</TableHead>
          <TableHead>Alpha / Tanpa Keterangan</TableHead>
          <TableHead>Persentase Kehadiran</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reports.map((item, idx) => (
          <TableRow key={idx}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">{item.student_name || item.name || "-"}</TableCell>
            <TableCell>{item.company_name || "-"}</TableCell>
            <TableCell className="font-medium text-emerald-600">{item.present_count || item.hadir || 0}</TableCell>
            <TableCell className="font-medium text-amber-600">{item.permit_count || item.izin || 0}</TableCell>
            <TableCell className="font-medium text-rose-600">{item.absent_count || item.alpha || 0}</TableCell>
            <TableCell>
              <Badge variant={(item.attendance_percentage || 100) >= 80 ? "success" : "danger"}>
                {item.attendance_percentage || 100}%
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
