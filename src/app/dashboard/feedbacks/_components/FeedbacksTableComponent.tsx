import React from "react";
import { Feedback } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, MessageSquare } from "lucide-react";

interface FeedbacksTableComponentProps {
  feedbacks: Feedback[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: Feedback) => void;
  onDelete: (id: number | string) => void;
  onDetail: (item: Feedback) => void;
}

export function FeedbacksTableComponent({
  feedbacks,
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
          <TableHead>Subjek / Pengirim</TableHead>
          <TableHead>Perusahaan / Cabang</TableHead>
          <TableHead>Tanggal Feedback</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {feedbacks.map((item) => {
          const rec = (item as unknown) as Record<string, unknown>;
          const companyObj = rec.company as Record<string, unknown> | undefined;
          return (
            <TableRow key={item.id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span>{item.title || (rec.subject as string) || "Feedback PKL"}</span>
                </div>
              </TableCell>
              <TableCell>{(rec.company_name as string) || (companyObj?.name as string) || "-"}</TableCell>
              <TableCell className="text-xs text-slate-500">{(rec.created_at as string) || "-"}</TableCell>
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
