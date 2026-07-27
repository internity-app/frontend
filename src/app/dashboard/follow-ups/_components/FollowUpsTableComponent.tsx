import React from "react";
import { FollowUp } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, AlertTriangle } from "lucide-react";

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
        {followUps.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>{(item as any).student_name || (item as any).student?.user?.name || "-"}</span>
              </div>
            </TableCell>
            <TableCell className="max-w-xs truncate text-xs text-slate-600 dark:text-slate-300">
              {(item as any).notes || (item as any).description || "-"}
            </TableCell>
            <TableCell>
              <Badge variant={(item as any).status === "Resolved" || (item as any).status === "Selesai" ? "success" : "warning"}>
                {(item as any).status || "Pending"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(item)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(item.id)}>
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
