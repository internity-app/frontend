"use client";

import { Edit2, Trash2, ShieldCheck, Mail, Phone, Eye } from "lucide-react";
import { User, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";

interface SchoolUsersTableComponentProps {
  users: User[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  currentPage: number;
  perPage: number;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onDetail: (user: User) => void;
}

export function SchoolUsersTableComponent({
  users,
  isLoading,
  error = null,
  canUpdate,
  canDelete,
  currentPage,
  perPage,
  onEdit,
  onDelete,
  onDetail,
}: SchoolUsersTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead>Nama Staf / NIP</TableHead>
          <TableHead>Kontak & Login</TableHead>
          <TableHead>Peran / Jabatan Sekolah</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-text-muted">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-teal mb-2"></div>
              <p className="text-xs font-medium">Memuat data staf sekolah...</p>
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : users.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-12 text-text-muted">
              <ShieldCheck size={36} className="mx-auto text-text-muted/60 mb-2" />
              <p className="text-sm font-semibold text-navy">Tidak Ada Data Staf Sekolah</p>
              <p className="text-xs">Belum ada pengguna sekolah yang terdaftar atau sesuai dengan filter pencarian.</p>
            </TableCell>
          </TableRow>
        ) : (
          users.map((user: User, index: number) => {
          const rowNumber = (currentPage - 1) * perPage + index + 1;
          const roles = user.roles || [];
          const nip = (user.profile?.nip as string) || "";

          return (
            <TableRow key={user.id}>
              <TableCell className="text-center font-mono text-xs text-text-muted">
                {rowNumber}
              </TableCell>

              <TableCell>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal font-bold text-xs">
                    {user.full_name ? user.full_name.substring(0, 2).toUpperCase() : "ST"}
                  </div>
                  <div className="space-y-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => onDetail(user)}
                      className="font-bold text-navy hover:text-teal transition text-left cursor-pointer text-sm p-0 h-auto"
                    >
                      {user.full_name || "Tanpa Nama"}
                    </Button>
                    {Boolean(nip) && (
                      <span className="block text-xs font-mono text-text-muted">
                        NIP: {nip}
                      </span>
                    )}
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-1.5 text-navy font-mono">
                    <Mail size={12} className="text-text-muted shrink-0" />
                    <span>{user.email || "-"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-text-muted font-mono">
                    <Phone size={12} className="shrink-0" />
                    <span>{user.phone_number || `@${user.username}`}</span>
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {roles.length > 0 ? (
                    roles.map((rObj, idx: number) => {
                      const rName = typeof rObj === "string" ? rObj : rObj.name;
                      return (
                        <Badge key={idx} variant="info">
                          {rName}
                        </Badge>
                      );
                    })
                  ) : (
                    <Badge variant="neutral">Staf Sekolah</Badge>
                  )}
                </div>
              </TableCell>

              <TableCell>
                {user.is_active ? (
                  <Badge variant="success">AKTIF</Badge>
                ) : (
                  <Badge variant="neutral">NONAKTIF</Badge>
                )}
              </TableCell>

              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onDetail(user)}
                    title="Lihat Detail"
                  >
                    <Eye size={14} className="text-blue" />
                  </Button>

                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(user)}
                      title="Edit Staf Sekolah"
                    >
                      <Edit2 size={13} className="text-amber" />
                    </Button>
                  </PermissionGate>

                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(user)}
                      title="Hapus Akun Staf"
                    >
                      <Trash2 size={13} />
                    </Button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          );
        })
      )}
      </TableBody>
    </Table>
  );
}
