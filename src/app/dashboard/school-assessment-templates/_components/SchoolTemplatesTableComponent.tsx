"use client";

import React from "react";
import { AssessmentTemplate } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, Layers, Percent } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface SchoolTemplatesTableComponentProps {
  templates: AssessmentTemplate[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (tpl: AssessmentTemplate) => void;
  onDelete: (tpl: AssessmentTemplate) => void;
}

export function SchoolTemplatesTableComponent({
  templates,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: SchoolTemplatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>NAMA TEMPLATE SIDANG</TableHead>
          <TableHead>JURUSAN TERKAIT</TableHead>
          <TableHead>JUMLAH KRITERIA</TableHead>
          <TableHead>TOTAL BOBOT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Memuat data template...
            </TableCell>
          </TableRow>
        ) : templates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Belum ada template penilaian sidang yang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          templates.map((tpl: AssessmentTemplate) => (
            <TableRow key={tpl.id}>
              <TableCell className="font-bold text-zinc-900">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                    <Layers size={16} />
                  </div>
                  <span>{tpl.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-xs text-zinc-600">
                {tpl.major?.name ? (
                  <span className="font-semibold text-zinc-800">{tpl.major.name}</span>
                ) : (
                  <span className="text-zinc-400 italic">Umum / Semua Jurusan</span>
                )}
              </TableCell>
              <TableCell className="text-xs text-zinc-700 font-medium">
                {tpl.items?.length || 0} Kriteria Aspek
              </TableCell>
              <TableCell className="text-xs font-bold text-emerald-700">
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 border border-emerald-200">
                  <Percent size={12} /> 100%
                </span>
              </TableCell>
              <TableCell className="text-xs">
                <div className="flex items-center justify-end gap-2">
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(tpl)}
                      title="Sunting Template"
                    >
                      <Edit2 size={14} />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(tpl)}
                      title="Hapus Template"
                    >
                      <Trash2 size={14} />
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
