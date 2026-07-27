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
        {attendances.map((rec) => {
          const item = (rec as unknown) as Record<string, unknown>;
          const studentObj = item.student as Record<string, unknown> | undefined;
          const userObj = studentObj?.user as Record<string, unknown> | undefined;

          const studentName = (item.student_name as string) || (studentObj?.full_name as string) || (userObj?.name as string) || (userObj?.full_name as string) || "-";
          const checkIn = (item.check_in_time as string) || (item.check_in_at as string) || "08:00";
          const checkOut = (item.check_out_time as string) || (item.check_out_at as string) || "17:00";
          const statusStr = (item.status as string) || "Present";
          const verificationStatus = (item.verification_status as string) || "Pending";

          const variantMapped = ATTENDANCE_STATUS_VARIANTS[statusStr];
          const badgeVariant = variantMapped === "error" ? "danger" : (variantMapped === "success" ? "success" : "neutral");

          return (
            <TableRow key={rec.id}>
              <TableCell className="font-semibold text-slate-900">
                {studentName}
              </TableCell>
              <TableCell className="text-xs">
                {checkIn} - {checkOut}
              </TableCell>
              <TableCell>
                <Badge variant={badgeVariant}>
                  {statusStr}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={verificationStatus === "Approved" ? "success" : "warning"}>
                  {verificationStatus}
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
          );
        })}
      </TableBody>
    </Table>
  );
}
