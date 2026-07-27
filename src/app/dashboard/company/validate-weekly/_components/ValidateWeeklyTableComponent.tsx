import React from "react";
import { WeeklyApproval } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { ShieldCheck, FileText } from "lucide-react";
import { APPROVAL_STATUS_VARIANTS } from "@/constants";

interface ValidateWeeklyTableComponentProps {
  approvals: WeeklyApproval[];
  canValidate: boolean;
  onVerify: (approval: WeeklyApproval) => void;
  onDetail: (approval: WeeklyApproval) => void;
}

export function ValidateWeeklyTableComponent({
  approvals,
  canValidate,
  onVerify,
  onDetail,
}: ValidateWeeklyTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa / Minggu Ke-</TableHead>
          <TableHead>Periode Tanggal</TableHead>
          <TableHead>Status Validasi DUDI</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {approvals.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div>
                <div>{(item as any).student_name || (item as any).student?.user?.name || "-"}</div>
                <div className="text-xs text-slate-400 font-normal">Minggu Ke-{(item as any).week_number || 1}</div>
              </div>
            </TableCell>
            <TableCell className="text-xs text-slate-500 font-medium">
              {(item as any).start_date || "-"} s/d {(item as any).end_date || "-"}
            </TableCell>
            <TableCell>
              <Badge variant={APPROVAL_STATUS_VARIANTS[(item as any).company_status || (item as any).status] === "error" ? "danger" : (APPROVAL_STATUS_VARIANTS[(item as any).company_status || (item as any).status] as any) || "neutral"}>
                {(item as any).company_status || (item as any).status || "Pending"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(item)}>
                  <FileText className="w-4 h-4 text-slate-500 mr-1" />
                  Detail
                </Button>
                {canValidate && (
                  <Button variant="outline" size="sm" onClick={() => onVerify(item)}>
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
