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
        {shifts.map((shift) => (
          <TableRow key={shift.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>{shift.name}</span>
              </div>
            </TableCell>
            <TableCell className="font-medium text-xs">
              {(shift as any).check_in_time || (shift as any).start_time || "08:00"} - {(shift as any).check_out_time || (shift as any).end_time || "17:00"}
            </TableCell>
            <TableCell>{(shift as any).company_branch?.name || "Semua Cabang"}</TableCell>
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
        ))}
      </TableBody>
    </Table>
  );
}
