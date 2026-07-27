import React from "react";
import { WorkSchedule } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Clock } from "lucide-react";

interface ShiftsTableComponentProps {
  shifts: WorkSchedule[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (shift: WorkSchedule) => void;
  onDelete: (id: number | string) => void;
  onDetail: (shift: WorkSchedule) => void;
}

export function ShiftsTableComponent({
  shifts,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: ShiftsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Shift</TableHead>
          <TableHead>Jam Masuk - Pulang</TableHead>
          <TableHead>Cabang</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {shifts.map((shift) => {
          const rec = (shift as unknown) as Record<string, unknown>;
          const checkIn = shift.check_in_start || (rec.check_in_time as string) || (rec.start_time as string) || "08:00";
          const checkOut = shift.check_out_end || (rec.check_out_time as string) || (rec.end_time as string) || "17:00";
          const branchObj = (rec.company_branch || rec.branch) as Record<string, unknown> | undefined;
          const branchName = (branchObj?.name as string) || "Semua Cabang";

          return (
            <TableRow key={shift.id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span>{shift.name}</span>
                </div>
              </TableCell>
              <TableCell className="font-medium text-xs">
                {checkIn} - {checkOut}
              </TableCell>
              <TableCell>{branchName}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(shift)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(shift)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(shift.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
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
