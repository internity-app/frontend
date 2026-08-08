"use client";

import { Feedback } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, MessageSquare } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface FeedbacksTableComponentProps {
  feedbacks: Feedback[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: Feedback) => void;
  onDelete: (item: Feedback) => void;
  onDetail: (item: Feedback) => void;
}

export function FeedbacksTableComponent({
  feedbacks,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: FeedbacksTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>JUDUL / SASARAN</TableHead>
          <TableHead>KATEGORI / PEMBIMBING</TableHead>
          <TableHead>PERTANYAAN</TableHead>
          <TableHead>STATUS</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-text-muted text-xs">
              Memuat data kuesioner feedback...
            </TableCell>
          </TableRow>
        ) : feedbacks.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-text-muted text-xs">
              Belum ada kuesioner feedback yang dibuat.
            </TableCell>
          </TableRow>
        ) : (
          feedbacks.map((fb: Feedback) => {
            const rec = (fb as unknown) as Record<string, unknown>;
            const targetRole = (rec.target_role as string) || (rec.role_target as string) || "Siswa";
            const questionsCount = ((rec.questions as unknown[])?.length || (rec.items as unknown[])?.length || 0);

            return (
              <TableRow key={fb.id}>
                <TableCell className="font-bold text-navy">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal/10 text-teal shrink-0">
                      <MessageSquare size={16} />
                    </div>
                    <span>{fb.title || (rec.name as string) || "Feedback PKL"}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant="neutral">
                    {targetRole}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-text-muted font-medium">
                  {questionsCount} Pertanyaan
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant={fb.is_active ? "success" : "neutral"}>
                    {fb.is_active ? "Aktif" : "Draft"}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(fb)}
                      title="Lihat Detail"
                      className="cursor-pointer"
                    >
                      <Eye size={14} className="text-blue" />
                    </Button>
                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(fb)}
                        title="Sunting Feedback"
                        className="cursor-pointer"
                      >
                        <Edit2 size={13} className="text-amber" />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDelete(fb)}
                        title="Hapus Feedback"
                        className="cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </PermissionGate>
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
