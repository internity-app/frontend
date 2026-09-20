"use client";

import { CompanyAssessmentTemplate, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, Layers, Percent } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface AssessmentTemplatesTableComponentProps {
  templates: CompanyAssessmentTemplate[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (tpl: CompanyAssessmentTemplate) => void;
  onDelete: (tpl: CompanyAssessmentTemplate) => void;
}

export function AssessmentTemplatesTableComponent({
  templates,
  isLoading,
  error,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: AssessmentTemplatesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">NAMA TEMPLATE POSISI</TableHead>
          <TableHead className="w-auto">PERUSAHAAN</TableHead>
          <TableHead className="w-auto">JUMLAH KRITERIA</TableHead>
          <TableHead className="w-auto">TOTAL BOBOT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-slate-500 text-xs">
              Memuat data template...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : templates.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-slate-500 text-xs">
              Belum ada template penilaian industri yang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          templates.map((tpl: CompanyAssessmentTemplate, idx) => (
            <TableRow key={tpl.id}>
              <TableCell className="text-center font-mono text-xs text-slate-500 font-medium">{idx + 1}</TableCell>
              <TableCell className="font-bold text-navy-internity">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-full bg-slate-50 text-blue-700 shrink-0">
                    <Layers size={16} />
                  </div>
                  <div>
                    <span>{tpl.name}</span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-xs text-slate-500">
                <span className="font-semibold text-navy-internity">{(tpl.company as { name?: string })?.name || "Umum"}</span>
              </TableCell>
              <TableCell className="text-xs text-navy-internity font-medium">
                {tpl.items?.length || 0} Kriteria Aspek
              </TableCell>
              <TableCell className="text-xs font-bold text-teal-internity">
                <Badge variant="success"><Percent size={12} /> 100%</Badge>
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
                      <Edit2 size={13} className="text-amber-500" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(tpl)}
                      title="Hapus Template"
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
