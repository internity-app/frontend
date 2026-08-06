"use client";

import React from "react";
import { FollowUp } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye, Edit3, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface FollowUpsTableComponentProps {
  followUps: FollowUp[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: FollowUp) => void;
  onDelete: (id: number, studentName: string) => void;
  onDetail: (item: FollowUp) => void;
}

const categoryLabels: Record<string, string> = {
  Recommendation: "Rekomendasi",
  Coaching: "Pembinaan",
  Note: "Catatan",
  Evaluation: "Evaluasi",
};

export function FollowUpsTableComponent({
  followUps,
  isLoading,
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
          <TableHead>SISWA TERKAIT</TableHead>
          <TableHead>KATEGORI & CATATAN</TableHead>
          <TableHead>STATUS TINDAK LANJUT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-zinc-400 text-xs">
              Memuat daftar catatan pembinaan...
            </TableCell>
          </TableRow>
        ) : followUps.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-zinc-400 text-xs">
              Belum ada catatan pembinaan atau tindak lanjut yang dicatat.
            </TableCell>
          </TableRow>
        ) : (
          followUps.map((item) => {
            const rec = item as unknown as Record<string, unknown>;
            const studentData = (rec.student || (item.internship_placement as unknown as Record<string, unknown>)?.student) as Record<string, string> | undefined;
            const studentName = item.student_name || studentData?.full_name || "Siswa PKL";
            const studentNis = studentData?.student_number || "-";
            const notesText = item.content || rec.notes || rec.description || "-";
            const categoryText = categoryLabels[item.category || ""] || item.category || "Pembinaan";
            const statusVal = String(item.status || "Pending");
            const isResolved = statusVal === "Resolved" || statusVal === "Completed" || statusVal === "Selesai";

            return (
              <TableRow key={item.id}>
                <TableCell className="font-bold text-zinc-900">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{String(studentName)}</span>
                      <span className="block text-xs font-mono font-normal text-zinc-500">
                        NIS: {String(studentNis)}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-zinc-700 max-w-xs">
                  <span className="inline-block font-semibold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded text-[11px] mb-1">
                    {categoryText}
                  </span>
                  <p className="truncate text-zinc-600 font-normal">{String(notesText)}</p>
                </TableCell>
                <TableCell className="text-xs">
                  {isResolved ? (
                    <Badge variant="success" className="inline-flex items-center gap-1">
                      <CheckCircle2 size={12} /> Selesai
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="inline-flex items-center gap-1">
                      <AlertCircle size={12} /> Perlu Penanganan
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(item)}
                      title="Lihat Detail"
                      className="cursor-pointer"
                    >
                      <Eye size={16} className="text-zinc-600" />
                    </Button>

                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onEdit(item)}
                        title="Edit Catatan"
                        className="text-blue-600 cursor-pointer"
                      >
                        <Edit3 size={16} />
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDelete(item.id, String(studentName))}
                        title="Hapus Catatan"
                        className="text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 size={16} />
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
