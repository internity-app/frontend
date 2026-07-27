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
        {journals.map((journal) => {
          const item = (journal as unknown) as Record<string, unknown>;
          const studentObj = item.student as Record<string, unknown> | undefined;
          const userObj = studentObj?.user as Record<string, unknown> | undefined;

          const studentName = (item.student_name as string) || (studentObj?.full_name as string) || (userObj?.name as string) || (userObj?.full_name as string) || "-";
          const dateStr = (item.date as string) || (item.created_at as string) || "-";
          const activities = (item.activities as string) || (item.summary as string) || (item.activity_summary as string) || "-";
          const statusStr = (item.status as string) || (item.verification_status as string) || "Pending";
          const variantMapped = APPROVAL_STATUS_VARIANTS[statusStr];
          const badgeVariant = variantMapped === "error" ? "danger" : (variantMapped === "success" ? "success" : "neutral");

          return (
            <TableRow key={journal.id}>
              <TableCell className="font-semibold text-slate-900">
                <div>
                  <div>{studentName}</div>
                  <div className="text-xs text-slate-400 font-normal">{dateStr}</div>
                </div>
              </TableCell>
              <TableCell className="max-w-xs truncate text-xs text-slate-600">
                {activities}
              </TableCell>
              <TableCell>
                <Badge variant={badgeVariant}>
                  {statusStr}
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
          );
        })}
      </TableBody>
    </Table>
  );
}
