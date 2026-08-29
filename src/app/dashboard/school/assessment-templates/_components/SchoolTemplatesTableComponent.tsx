"use client";

import { SchoolAssessmentTemplate, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, Layers, Percent } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface SchoolTemplatesTableComponentProps {
  templates: SchoolAssessmentTemplate[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (tpl: SchoolAssessmentTemplate) => void;
  onDelete: (tpl: SchoolAssessmentTemplate) => void;
}

export function SchoolTemplatesTableComponent({
  templates,
  isLoading,
  error,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: SchoolTemplatesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">NAMA TEMPLATE SIDANG</TableHead>
          <TableHead className="w-auto">JURUSAN</TableHead>
          <TableHead className="w-auto">JUMLAH KRITERIA</TableHead>
          <TableHead className="w-auto">TOTAL BOBOT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-text-muted text-xs">
              Memuat data template...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : templates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-text-muted text-xs">
              Belum ada template penilaian sekolah yang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          templates.map((tpl: SchoolAssessmentTemplate, idx) => (
            <TableRow key={tpl.id}>
              <TableCell className="text-center font-mono text-xs text-text-muted font-medium">{idx + 1}</TableCell>
              <TableCell className="font-bold text-navy">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-full bg-bg text-blue shrink-0">
                    <Layers size={16} />
                  </div>
                  <span>{tpl.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-xs text-text-muted">
                {tpl.major?.name ? (
                  <span className="font-semibold text-navy">{tpl.major.name}</span>
                ) : (
                  <span className="text-text-muted italic">Umum / Semua Jurusan</span>
                )}
              </TableCell>
              <TableCell className="text-xs text-navy font-medium">
                {tpl.items?.length || 0} Kriteria Aspek
              </TableCell>
              <TableCell className="text-xs font-bold text-teal">
                <span className="inline-flex items-center gap-1 rounded bg-teal/10 px-2 py-0.5 border border-teal/20">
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
                      <Edit2 size={13} className="text-amber" />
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
