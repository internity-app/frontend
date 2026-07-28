"use client";

import React from "react";
import { User, Role } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, Info } from "lucide-react";

interface UsersTableComponentProps {
  users: User[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  currentPage: number;
  perPage: number;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  formatJoinedDate: (dateString?: string) => string;
}

function getInitials(name: string): string {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getRoleBadgeClasses(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("super admin")) return "bg-red-50 text-red-700 border-red-200";
  if (n.includes("perusahaan") || n.includes("lapangan") || n.includes("industri")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (n.includes("siswa")) return "bg-violet-50 text-violet-700 border-violet-200";
  if (n.includes("orang tua") || n.includes("wali")) return "bg-amber-50 text-amber-700 border-amber-200";
  if (["kepala sekolah", "hubin", "kaprog", "wali kelas", "pembimbing"].some(s => n.includes(s))) {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }
  return "bg-zinc-50 text-zinc-700 border-zinc-200";
}

import PermissionGate from "@/components/auth/PermissionGate";

export function UsersTableComponent({
  users,
  isLoading,
  canUpdate,
  canDelete,
  currentPage,
  perPage,
  onEdit,
  onDelete,
  formatJoinedDate,
}: UsersTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead>Pengguna</TableHead>
          <TableHead>Email</TableHead>
          <TableHead className="text-start w-40">Kategori Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Tgl Terdaftar</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={7} className="py-20 text-center text-zinc-400 italic">
              Memuat data pengguna...
            </TableCell>
          </TableRow>
        ) : users.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="py-20 text-center text-zinc-400 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-zinc-300" />
                <span>Tidak ada pengguna ditemukan. Sesuaikan kriteria pencarian Anda.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          users.map((u: User, index: number) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            return (
              <TableRow key={u.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                  {rowNumber}
                </TableCell>
                
                <TableCell className="font-semibold text-zinc-950">
                  <div className="flex items-center gap-3">
                    {u.avatar ? (
                      <div className="h-9 w-9 rounded-full border border-zinc-200 overflow-hidden shadow-sm shrink-0">
                        <img 
                          src={u.avatar} 
                          alt={u.full_name} 
                          className="h-full w-full object-cover" 
                        />
                      </div>
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-xs shadow-sm shrink-0 select-none">
                        {getInitials(u.full_name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="font-bold text-zinc-950 block truncate max-w-44" title={u.full_name}>
                        {u.full_name}
                      </span>
                      <span className="text-xs text-zinc-400 block font-mono">
                        @{u.username}
                      </span>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="font-mono text-zinc-900 text-sm">
                  {u.email}
                </TableCell>

                <TableCell className="text-start w-40">
                  <div className="flex flex-wrap gap-1">
                    {u.roles && u.roles.length > 0 ? (
                      u.roles.map((r: Role | string) => {
                        const rName = typeof r === "string" ? r : r.name;
                        return (
                          <span key={rName} className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-bold tracking-tight leading-none ${getRoleBadgeClasses(rName)}`}>
                            {rName}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-xs text-zinc-400 italic font-medium">No role</span>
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

                <TableCell className="font-mono text-zinc-500 text-xs">
                  {formatJoinedDate(u.created_at)}
                </TableCell>

                <TableCell className="text-right w-24">
                  <div className="flex justify-end items-center gap-2">
                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(u)}
                        title="Sunting Pengguna"
                      >
                        <Edit2 size={13} />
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
