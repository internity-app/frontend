import React from "react";
import { Role } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Shield, Edit2, Trash2 } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface RbacTableComponentProps {
  roles: Role[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (role: Role) => void;
  onDelete: (id: number | string) => void;
}

export function RbacTableComponent({
  roles,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: RbacTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Role Hak Akses</TableHead>
          <TableHead>Jumlah Permission</TableHead>
          <TableHead>Tipe Role</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {roles.map((role) => (
          <TableRow key={role.id}>
            <TableCell className="font-semibold text-slate-900">
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-blue-600" />
                <span>{role.name}</span>
              </div>
            </TableCell>
            <TableCell>{(role as any).permissions_count || (role as any).permissions?.length || 0} Permission</TableCell>
            <TableCell>
              <Badge variant="neutral">
                {(role as any).guard_name || "web"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <PermissionGate canAccess={canUpdate}>
                  <Button variant="ghost" size="sm" onClick={() => onEdit(role)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                </PermissionGate>
                <PermissionGate canAccess={canDelete}>
                  <Button variant="ghost" size="sm" onClick={() => onDelete(role.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </PermissionGate>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
