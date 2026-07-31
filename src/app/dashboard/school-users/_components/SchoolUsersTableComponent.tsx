"use client";

import React from "react";
import { Edit2, Trash2, ShieldCheck, Mail, Phone, Eye } from "lucide-react";
import { User, Role } from "@/types";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";

interface SchoolUsersTableComponentProps {
  users: User[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  currentPage: number;
  perPage: number;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onDetail: (user: User) => void;
  formatJoinedDate: (date: string) => string;
}

export function SchoolUsersTableComponent({
  users,
  isLoading,
  canUpdate,
  canDelete,
  currentPage,
  perPage,
  onEdit,
  onDelete,
  onDetail,
  formatJoinedDate
}: SchoolUsersTableComponentProps) {
  if (isLoading) {
    return (
      <div className="p-8 text-center text-text-muted">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
        <p className="text-xs font-medium">Memuat data staf sekolah...</p>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="p-12 text-center text-text-muted space-y-2">
        <ShieldCheck size={36} className="mx-auto text-text-muted/60" />
        <p className="text-sm font-semibold text-navy">Tidak Ada Data Staf Sekolah</p>
        <p className="text-xs">Belum ada pengguna sekolah yang terdaftar atau sesuai dengan filter pencarian.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead>Nama Staf / NIP</TableHead>
          <TableHead>Kontak & Login</TableHead>
          <TableHead>Peran / Jabatan Sekolah</TableHead>
          <TableHead>Tgl Terdaftar</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user: User, index: number) => {
          const rowNumber = (currentPage - 1) * perPage + index + 1;
          const roles = user.roles || [];
          const profile = (user as unknown as Record<string, unknown>).school_supervisor as Record<string, unknown> | undefined;
          const nip = (profile?.nip as string) || (profile?.employee_number as string) || (user as unknown as Record<string, unknown>).nip as string;

          return (
            <TableRow key={user.id}>
              <TableCell className="text-center font-mono text-xs text-text-muted">
                {rowNumber}
              </TableCell>

              <TableCell>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
                    {user.full_name ? user.full_name.substring(0, 2).toUpperCase() : "ST"}
                  </div>
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => onDetail(user)}
                      className="font-bold text-navy hover:text-primary transition text-left cursor-pointer text-sm"
                    >
                      {user.full_name || "Tanpa Nama"}
                    </button>
                    {nip && (
                      <span className="block text-xs font-mono text-text-muted">
                        NIP: {nip}
                      </span>
                    )}
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-1.5 text-navy font-medium">
                    <Mail size={12} className="text-text-muted shrink-0" />
                    <span>{user.email || "-"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-text-muted">
                    <Phone size={12} className="shrink-0" />
                    <span>{user.phone_number || `@${user.username}`}</span>
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {roles.length > 0 ? (
                    roles.map((r: Role | string, idx: number) => {
                      const name = typeof r === "string" ? r : r.name;
                      return (
                        <Badge key={idx} variant="info">
                          {name}
                        </Badge>
                      );
                    })
                  ) : (
                    <Badge variant="neutral">Staf Sekolah</Badge>
                  )}
                </div>
              </TableCell>

              <TableCell className="text-xs text-text-muted">
                {user.created_at ? formatJoinedDate(user.created_at) : "-"}
              </TableCell>

              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onDetail(user)}
                    title="Lihat Detail"
                  >
                    <Eye size={14} />
                  </Button>

                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onEdit(user)}
                      title="Edit Staf Sekolah"
                    >
                      <Edit2 size={14} />
                    </Button>
                  </PermissionGate>

                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(user)}
                      className="text-danger hover:bg-danger/10"
                      title="Hapus Akun Staf"
                    >
                      <Trash2 size={14} />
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
