"use client";

import React from "react";
import { User } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Shield } from "lucide-react";

interface UsersTableComponentProps {
  users: User[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (user: User) => void;
  onDelete: (id: number | string) => void;
}

export function UsersTableComponent({
  users,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: UsersTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pengguna</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role / Tipe</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">{user.username || user.email}</TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>
              <div className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-500" />
                <span className="text-xs font-medium">{user.roles?.[0]?.name || (user as any).role_name || "User"}</span>
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={user.is_active ? "success" : "neutral"}>
                {user.is_active ? "Aktif" : "Non-aktif"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(user)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(user.id)}>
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
