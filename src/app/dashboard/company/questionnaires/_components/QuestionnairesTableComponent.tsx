"use client";

import React from "react";
import { AxiosError } from "axios";
import { CompanyQuestionnaire, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { FileText, Edit2, Trash2, CheckCircle2 } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface QuestionnairesTableComponentProps {
  questionnaires: CompanyQuestionnaire[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: CompanyQuestionnaire) => void;
  onDelete: (item: CompanyQuestionnaire) => void;
}

export function QuestionnairesTableComponent({
  questionnaires,
  isLoading,
  error,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: QuestionnairesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">JUDUL KUESIONER</TableHead>
          <TableHead className="w-auto">PERUSAHAAN</TableHead>
          <TableHead className="w-auto">BUTIR SOAL</TableHead>
          <TableHead className="w-auto">STATUS</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Memuat data kuesioner...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : questionnaires.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Belum ada kuesioner perusahaan yang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          questionnaires.map((q) => (
            <TableRow key={q.id}>
              <TableCell className="font-bold text-navy-internity">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-full bg-slate-50 text-blue-700 shrink-0">
                    <FileText size={16} />
                  </div>
                  <span>{q.title}</span>
                </div>
              </TableCell>
              <TableCell className="text-xs text-slate-500">
                {q.company?.name || "Perusahaan"}
              </TableCell>
              <TableCell className="text-xs text-navy-internity font-medium">
                {q.questions?.length || 0} Pertanyaan
              </TableCell>
              <TableCell className="text-xs">
                {q.is_active ? (
                  <Badge variant="success" className="inline-flex items-center gap-1">
                    <CheckCircle2 size={12} /> Aktif
                  </Badge>
                ) : (
                  <Badge variant="neutral">Non-Aktif</Badge>
                )}
              </TableCell>
              <TableCell className="text-xs">
                <div className="flex items-center justify-end gap-2">
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(q)}
                      title="Sunting Kuesioner"
                    >
                      <Edit2 size={13} className="text-amber-500" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(q)}
                      title="Hapus Kuesioner"
                    >
                      <Trash2 size={13} />
                    </Button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
