import React from "react";
import { DailyReport } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { FileText, Eye } from "lucide-react";
import { APPROVAL_STATUS_VARIANTS } from "@/constants";

interface JournalReportTableComponentProps {
  reports: DailyReport[];
  onDetail?: (report: DailyReport) => void;
}

export function JournalReportTableComponent({
  reports,
  onDetail,
}: JournalReportTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa / Tanggal</TableHead>
          <TableHead>Perusahaan</TableHead>
          <TableHead>Ringkasan Kegiatan</TableHead>
          <TableHead>Status Validasi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reports.map((report) => (
          <TableRow key={report.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div>
                <div>{(report as any).student_name || (report as any).student?.user?.name || "-"}</div>
                <div className="text-xs text-slate-400 font-normal">{(report as any).date || (report as any).created_at}</div>
              </div>
            </TableCell>
            <TableCell>{(report as any).company_name || "-"}</TableCell>
            <TableCell className="max-w-xs truncate text-xs text-slate-600 dark:text-slate-300">
              {(report as any).activities || (report as any).summary || "-"}
            </TableCell>
            <TableCell>
              <Badge variant={APPROVAL_STATUS_VARIANTS[(report as any).status] === "error" ? "danger" : (APPROVAL_STATUS_VARIANTS[(report as any).status] as any) || "neutral"}>
                {(report as any).status || "Approved"}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
