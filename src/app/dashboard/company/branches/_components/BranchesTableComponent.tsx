import React from "react";
import { CompanyBranch } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, MapPin } from "lucide-react";

interface BranchesTableComponentProps {
  branches: CompanyBranch[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (branch: CompanyBranch) => void;
  onDelete: (id: number | string) => void;
  onDetail: (branch: CompanyBranch) => void;
}

export function BranchesTableComponent({
  branches,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: BranchesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Cabang</TableHead>
          <TableHead>Alamat & Kontak</TableHead>
          <TableHead>Penanggung Jawab</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {branches.map((branch) => {
          const rec = (branch as unknown) as Record<string, unknown>;
          const contact = branch.address || (rec.phone as string) || "-";
          const picName = (rec.manager_name as string) || (rec.pic_name as string) || "-";

          return (
            <TableRow key={branch.id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <span>{branch.name}</span>
                </div>
              </TableCell>
              <TableCell>{contact}</TableCell>
              <TableCell>{picName}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(branch)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(branch)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(branch.id)}>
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
