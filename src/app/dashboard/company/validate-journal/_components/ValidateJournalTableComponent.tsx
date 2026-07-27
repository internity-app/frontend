import React from "react";
import { DailyReport } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { ShieldCheck, FileText } from "lucide-react";
import { APPROVAL_STATUS_VARIANTS } from "@/constants";

interface ValidateJournalTableComponentProps {
  journals: DailyReport[];
  canValidate: boolean;
  onVerify: (journal: DailyReport) => void;
  onDetail: (journal: DailyReport) => void;
}

export function ValidateJournalTableComponent({
  journals,
  canValidate,
  onVerify,
  onDetail,
}: ValidateJournalTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa / Tanggal</TableHead>
          <TableHead>Ringkasan Kegiatan</TableHead>
          <TableHead>Status Validasi</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {journals.map((journal) => (
          <TableRow key={journal.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div>
                <div>{(journal as any).student_name || (journal as any).student?.user?.name || "-"}</div>
                <div className="text-xs text-slate-400 font-normal">{(journal as any).date || (journal as any).created_at}</div>
              </div>
            </TableCell>
            <TableCell className="max-w-xs truncate text-xs text-slate-600 dark:text-slate-300">
              {(journal as any).activities || (journal as any).summary || "-"}
            </TableCell>
            <TableCell>
              <Badge variant={APPROVAL_STATUS_VARIANTS[(journal as any).status] === "error" ? "danger" : (APPROVAL_STATUS_VARIANTS[(journal as any).status] as any) || "neutral"}>
                {(journal as any).status || "Pending"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(journal)}>
                  <FileText className="w-4 h-4 text-slate-500 mr-1" />
                  Detail
                </Button>
                {canValidate && (
                  <Button variant="outline" size="sm" onClick={() => onVerify(journal)}>
                    <ShieldCheck className="w-4 h-4 mr-1 text-blue-600" />
                    Validasi
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
