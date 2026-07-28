import React from "react";
import { Announcement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Megaphone } from "lucide-react";

interface AnnouncementsTableComponentProps {
  announcements: Announcement[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: Announcement) => void;
  onDelete: (id: number | string) => void;
  onDetail: (item: Announcement) => void;
}

export function AnnouncementsTableComponent({
  announcements,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: AnnouncementsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Judul Pengumuman</TableHead>
          <TableHead>Target Pembaca</TableHead>
          <TableHead>Tanggal Dibuat</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {announcements.map((item) => {
          const rec = item as unknown as Record<string, unknown>;
          const targetText = (rec.target_role as string) || (rec.target as string) || "Semua Role";
          const createdAtText = (rec.created_at as string) || "-";

          return (
            <TableRow key={item.id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 text-blue-600" />
                  <span>{item.title}</span>
                </div>
              </TableCell>
              <TableCell>{targetText}</TableCell>
              <TableCell className="text-xs text-slate-500">{createdAtText}</TableCell>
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
          );
        })}
      </TableBody>
    </Table>
  );
}
