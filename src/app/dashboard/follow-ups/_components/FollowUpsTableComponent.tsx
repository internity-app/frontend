import React from "react";
import { FollowUp } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, AlertTriangle } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface FollowUpsTableComponentProps {
  followUps: FollowUp[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: FollowUp) => void;
  onDelete: (id: number | string) => void;
  onDetail: (item: FollowUp) => void;
}

export function FollowUpsTableComponent({
  followUps,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: FollowUpsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa Terkait</TableHead>
          <TableHead>Kategori Masalah / Catatan</TableHead>
          <TableHead>Status Tindak Lanjut</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {followUps.map((item) => {
          const rec = item as unknown as Record<string, unknown>;
          const studentName = item.student_name || (rec.student as Record<string, unknown>)?.full_name || ((rec.student as Record<string, unknown>)?.user as Record<string, unknown>)?.name || "-";
          const notesText = item.content || rec.notes || rec.description || "-";
          const statusVal = String(item.status || "Pending");
          const isResolved = statusVal === "Resolved" || statusVal === "Completed" || statusVal === "Selesai";

          return (
            <TableRow key={item.id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>{String(studentName)}</span>
                </div>
              </TableCell>
              <TableCell className="max-w-xs truncate text-xs text-slate-600">
                {String(notesText)}
              </TableCell>
              <TableCell>
                <Badge variant={isResolved ? "success" : "warning"}>
                  {String(statusVal)}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => onDetail(item)}>
                    <Eye className="w-4 h-4 text-slate-500" />
                  </Button>
                  <PermissionGate canAccess={canUpdate}>
                    <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>
                      <Edit2 className="w-4 h-4 text-blue-600" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button variant="ghost" size="sm" onClick={() => onDelete(item.id)}>
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
