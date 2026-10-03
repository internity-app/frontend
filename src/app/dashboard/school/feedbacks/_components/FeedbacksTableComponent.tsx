"use client";

import { Feedback, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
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
  error?: AxiosError<ApiErrorResponse> | null;
}

export function FeedbacksTableComponent({
  feedbacks,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
  error,
}: FeedbacksTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">JUDUL FEEDBACK</TableHead>
          <TableHead className="w-auto">TARGET FEEDBACK</TableHead>
          <TableHead className="w-auto">STATUS</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Memuat data kuesioner feedback...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : feedbacks.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Belum ada kuesioner feedback yang dibuat.
            </TableCell>
          </TableRow>
        ) : (
          feedbacks.map((fb: Feedback, idx) => {
            const getTargetRoleLabel = (role: string) => {
              switch (role) {
                case "Student": return "Siswa PKL";
                case "Parent": return "Orang Tua / Wali";
                case "SchoolSupervisor": return "Pembimbing Sekolah";
                case "CompanySupervisor": return "Pembimbing Industri";
                default: return role || "-";
              }
            };

            return (
              <TableRow key={fb.id}>
                <TableCell className="text-center font-mono text-xs text-slate-500 font-medium">{idx + 1}</TableCell>
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
                      <MessageSquare size={16} />
                    </div>
                    <span>{fb.title || "Feedback PKL"}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant="neutral">
                    {getTargetRoleLabel(fb.target_role || "")}
                  </Badge>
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
                      <Eye size={14} className="text-blue-700" />
                    </Button>
                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(fb)}
                        title="Sunting Feedback"
                        className="cursor-pointer"
                      >
                        <Edit2 size={13} className="text-amber-500" />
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
