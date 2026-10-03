"use client";

import React from "react";
import { AxiosError } from "axios";
import { FollowUp, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye, Edit2, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface FollowUpsTableComponentProps {
  followUps: FollowUp[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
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
  error,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: FollowUpsTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">SISWA TERKAIT</TableHead>
          <TableHead className="w-auto">KATEGORI & CATATAN</TableHead>
          <TableHead className="w-auto">STATUS TINDAK LANJUT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-500 text-xs">
              Memuat daftar catatan pembinaan...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : followUps.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-500 text-xs">
              Belum ada catatan pembinaan atau tindak lanjut yang dicatat.
            </TableCell>
          </TableRow>
        ) : (
          followUps.map((item) => {
            const studentName = item.student_name || "Siswa PKL";
            const notesText = item.content || "-";
            const categoryText = categoryLabels[item.category] || item.category;
            const statusVal = item.status;
            const isResolved = statusVal === "Completed";

            return (
              <TableRow key={item.id}>
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-slate-50 text-teal-internity shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{studentName} - {item.class_name}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-navy-internity max-w-xs">
                  <span className="inline-block font-semibold text-navy-internity bg-slate-50 px-2 py-0.5 rounded text-xs mb-1">
                    {categoryText}
                  </span>
                  <p className="truncate text-slate-500 font-normal">{notesText}</p>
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
                      <Eye size={14} className="text-blue-700" />
                    </Button>

                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(item)}
                        title="Edit Catatan"
                        className="cursor-pointer"
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDelete(item.id, studentName)}
                        title="Hapus Catatan"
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
