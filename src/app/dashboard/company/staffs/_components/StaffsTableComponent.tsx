import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, UserCheck, Building2 } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface StaffsTableComponentProps {
  staffs: unknown[];
  canUpdate: boolean;
  canDelete: boolean;
  showCompanyColumn?: boolean;
  onEdit: (staff: unknown) => void;
  onDelete: (id: number | string) => void;
}

export function StaffsTableComponent({
  staffs,
  canUpdate,
  canDelete,
  showCompanyColumn = false,
  onEdit,
  onDelete,
}: StaffsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Staf / Pembimbing</TableHead>
          <TableHead>Role</TableHead>
          {showCompanyColumn && <TableHead>Perusahaan</TableHead>}
          <TableHead>Jabatan</TableHead>
          <TableHead>Email / Kontak</TableHead>
          <TableHead>Cabang Ditugaskan</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {staffs.map((item, idx) => {
          const rec = (item as unknown) as Record<string, unknown>;
          const id = (rec.id as number | string) || idx;
          const userObj = (rec.user as Record<string, unknown>) || rec;
          const name = (userObj.full_name as string) || (userObj.name as string) || (userObj.username as string) || (rec.name as string) || "-";
          const email = (userObj.email as string) || (rec.email as string) || "-";
          const position = (rec.position as string) || (userObj.position as string) || "-";
          const companyObj = (rec.company as Record<string, unknown>) || (userObj.company as Record<string, unknown>);
          const companyName = (companyObj?.name as string) || "-";
          
          const roleObj = (rec.role as Record<string, unknown>) || (userObj.role as Record<string, unknown>);
          const rolesArray = (userObj.roles as Record<string, unknown>[]) || (rec.roles as Record<string, unknown>[]);
          const roleName = (roleObj?.name as string) || (rolesArray && rolesArray.length > 0 ? (rolesArray[0].name as string) : "Pembimbing Perusahaan");

          const branches = (rec.company_branches as Record<string, unknown>[]) || (rec.companyBranches as Record<string, unknown>[]) || [];
          const branchNames = branches.length > 0 ? branches.map(b => b.name).join(", ") : (rec.company_branch ? ((rec.company_branch as Record<string, unknown>).name as string) : "Semua Cabang");
          const isActive = userObj.is_active !== false && rec.is_active !== false;

          return (
            <TableRow key={id}>
              <TableCell className="font-semibold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{name}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="neutral">
                  {roleName}
                </Badge>
              </TableCell>
              {showCompanyColumn && (
                <TableCell>
                  <div className="flex items-center gap-1 text-zinc-700">
                    <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{companyName}</span>
                  </div>
                </TableCell>
              )}
              <TableCell className="font-medium text-zinc-700">{position}</TableCell>
              <TableCell className="text-zinc-600">{email}</TableCell>
              <TableCell>{branchNames}</TableCell>
              <TableCell>
                <Badge variant={isActive ? "success" : "neutral"}>
                  {isActive ? "Aktif" : "Non-aktif"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <PermissionGate canAccess={canUpdate}>
                    <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>
                      <Edit2 className="w-4 h-4 text-blue-600" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button variant="ghost" size="sm" onClick={() => onDelete(id)}>
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
