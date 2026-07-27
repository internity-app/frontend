import React from "react";
import { User as UserType } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, UserCheck } from "lucide-react";

interface StaffsTableComponentProps {
  staffs: UserType[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (staff: UserType) => void;
  onDelete: (id: number | string) => void;
  onDetail: (staff: UserType) => void;
}

export function StaffsTableComponent({
  staffs,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: StaffsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Staf / Pembimbing</TableHead>
          <TableHead>Email / Kontak</TableHead>
          <TableHead>Cabang Ditugaskan</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {staffs.map((staff) => (
          <TableRow key={staff.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>{staff.username || staff.email}</span>
              </div>
            </TableCell>
            <TableCell>{staff.email}</TableCell>
            <TableCell>{(staff as any).company_branch?.name || "Semua Cabang"}</TableCell>
            <TableCell>
              <Badge variant={staff.is_active ? "success" : "neutral"}>
                {staff.is_active ? "Aktif" : "Non-aktif"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(staff)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(staff)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(staff.id)}>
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
