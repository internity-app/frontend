"use client";

import Image from "next/image";
import { User, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, Info, Eye } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { getRoleCategory } from "@/lib/utils";

interface UsersTableComponentProps {
  users: User[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  currentPage: number;
  perPage: number;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onDetail?: (user: User) => void;
}

type BadgeVariant = "danger" | "info" | "success" | "warning" | "neutral";

function getRoleBadgeVariant(roleName: string): BadgeVariant {
  const n = roleName.toLowerCase();
  if (n.includes("super admin")) return "danger";

  const category = getRoleCategory(roleName);
  switch (category) {
    case "sekolah":
      return "info";
    case "perusahaan":
      return "success";
    case "orang_tua":
      return "warning";
    case "siswa":
      return "info";
    default:
      return "neutral";
  }
}

function getInitials(name: string): string {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function UsersTableComponent({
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
}: UsersTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead className="w-auto">Pengguna</TableHead>
          <TableHead className="w-auto">Email</TableHead>
          <TableHead className="text-start w-40">Kategori Role</TableHead>
          <TableHead className="w-auto">Status</TableHead>
          <TableHead className="text-right w-28">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="py-20 text-center text-slate-500 italic">
              Memuat data pengguna...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : users.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="py-20 text-center text-slate-500 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-slate-500/50" />
                <span>Tidak ada pengguna ditemukan. Sesuaikan kriteria pencarian Anda.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          users.map((u: User, index: number) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            return (
              <TableRow key={u.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-slate-500">
                  {rowNumber}
                </TableCell>

                <TableCell className="font-semibold text-navy-internity">
                  <div className="flex items-center gap-3 cursor-pointer" onClick={() => onDetail?.(u)}>
                    {u.avatar ? (
                      <div className="h-9 w-9 rounded-full border border-slate-200 overflow-hidden shadow-sm shrink-0">
                        <Image width={36} height={36} unoptimized
                          src={u.avatar}
                          alt={u.full_name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-slate-50 border border-slate-200 text-navy-internity flex items-center justify-center font-bold text-xs shadow-sm shrink-0 select-none">
                        {getInitials(u.full_name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="font-bold text-navy-internity block truncate max-w-44 hover:underline" title={u.full_name}>
                        {u.full_name}
                      </span>
                      <span className="text-xs text-slate-500 block font-mono">
                        @{u.username}
                      </span>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="font-mono text-navy-internity text-sm">
                  {u.email}
                </TableCell>

                <TableCell className="text-start w-40">
                  <div className="flex flex-wrap gap-1">
                    {u.roles && u.roles.length > 0 ? (
                      u.roles.map((rObj) => {
                        const rName = typeof rObj === "string" ? rObj : rObj.name;
                        return (
                          <Badge key={rName} variant={getRoleBadgeVariant(rName)}>
                            {rName}
                          </Badge>
                        );
                      })
                    ) : (
                      <span className="text-xs text-slate-500 italic font-medium">No role</span>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  {u.is_active ? (
                    <Badge variant="success">AKTIF</Badge>
                  ) : (
                    <Badge variant="neutral">NONAKTIF</Badge>
                  )}
                </TableCell>

                <TableCell className="text-right w-28">
                  <div className="flex justify-end items-center gap-1.5">
                    {onDetail && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDetail(u)}
                        title="Lihat Detail Pengguna"
                      >
                        <Eye size={14} className="text-blue-700" />
                      </Button>
                    )}
                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(u)}
                        title="Sunting Pengguna"
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDelete(u)}
                        title="Hapus Pengguna"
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
