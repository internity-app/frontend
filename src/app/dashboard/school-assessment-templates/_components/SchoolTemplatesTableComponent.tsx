import React from "react";
import { AssessmentTemplate } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Trash2 } from "lucide-react";

interface SchoolTemplatesTableComponentProps {
  templates: AssessmentTemplate[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (tpl: AssessmentTemplate) => void;
  onDelete: (id: number | string) => void;
}

export function SchoolTemplatesTableComponent({
  templates,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: SchoolTemplatesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Template Sekolah</TableHead>
          <TableHead>Jurusan / Bobot</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {templates.map((tpl) => (
          <TableRow key={tpl.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">{(tpl as any).title || tpl.name}</TableCell>
            <TableCell>{(tpl as any).major?.name || "Semua Jurusan"}</TableCell>
            <TableCell>
              <Badge variant={(tpl as any).is_active ? "success" : "neutral"}>
                {(tpl as any).is_active ? "Aktif" : "Non-aktif"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(tpl)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(tpl.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
