import React from "react";
import { AttendanceRecord } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { CheckCircle, Clock, AlertTriangle, ShieldCheck } from "lucide-react";
import { ATTENDANCE_STATUS_VARIANTS } from "@/constants";

interface AttendanceTableComponentProps {
  attendances: AttendanceRecord[];
  canValidate: boolean;
  onVerify: (record: AttendanceRecord) => void;
}

export function AttendanceTableComponent({
  attendances,
  canValidate,
  onVerify,
}: AttendanceTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa</TableHead>
          <TableHead>Jam Masuk / Pulang</TableHead>
          <TableHead>Status Presensi</TableHead>
          <TableHead>Status Validasi</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {attendances.map((rec) => (
          <TableRow key={rec.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              {(rec as any).student_name || (rec as any).student?.user?.name || "-"}
            </TableCell>
            <TableCell className="text-xs">
              {(rec as any).check_in_time || "08:00"} - {(rec as any).check_out_time || "17:00"}
            </TableCell>
            <TableCell>
              <Badge variant={ATTENDANCE_STATUS_VARIANTS[(rec as any).status] === "error" ? "danger" : (ATTENDANCE_STATUS_VARIANTS[(rec as any).status] as any) || "neutral"}>
                {(rec as any).status || "Present"}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant={(rec as any).verification_status === "Approved" ? "success" : "warning"}>
                {(rec as any).verification_status || "Pending"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              {canValidate && (
                <Button variant="outline" size="sm" onClick={() => onVerify(rec)}>
                  <ShieldCheck className="w-4 h-4 mr-1 text-blue-600" />
                  Validasi
                </Button>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
