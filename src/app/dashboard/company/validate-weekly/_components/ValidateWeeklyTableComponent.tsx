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
        {approvals.map((item) => {
          const rec = (item as unknown) as Record<string, unknown>;
          const studentObj = rec.student as Record<string, unknown> | undefined;
          const userObj = studentObj?.user as Record<string, unknown> | undefined;

          const studentName = (rec.student_name as string) || (studentObj?.full_name as string) || (userObj?.name as string) || (userObj?.full_name as string) || "-";
          const weekNum = (rec.week_number as number) || 1;
          const startDate = (rec.start_date as string) || "-";
          const endDate = (rec.end_date as string) || "-";
          const statusStr = (rec.company_status as string) || (rec.status as string) || "Pending";
          const variantMapped = APPROVAL_STATUS_VARIANTS[statusStr];
          const badgeVariant = variantMapped === "error" ? "danger" : (variantMapped === "success" ? "success" : "neutral");

          return (
            <TableRow key={item.id}>
              <TableCell className="font-semibold text-slate-900">
                <div>
                  <div>{studentName}</div>
                  <div className="text-xs text-slate-400 font-normal">Minggu Ke-{weekNum}</div>
                </div>
              </TableCell>
              <TableCell className="text-xs text-slate-500 font-medium">
                {startDate} s/d {endDate}
              </TableCell>
              <TableCell>
                <Badge variant={badgeVariant}>
                  {statusStr}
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
          );
        })}
      </TableBody>
    </Table>
  );
}
