"use client";

import Link from "next/link";
import { Edit2, Trash2, Tag, Calendar } from "lucide-react";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { AxiosError } from "axios";
import { Category, ApiErrorResponse } from "@/types";
import { formatDate } from "@/lib/utils";

interface CategoryTableComponentProps {
  categories: Category[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  onDeleteClick: (category: Category) => void;
  hasPermission: (perm: string) => boolean;
}

export default function CategoryTableComponent({
  categories,
  isLoading,
  error,
  onDeleteClick,
  hasPermission,
}: CategoryTableComponentProps) {
  const canEdit = hasPermission("categories:update");
  const canDelete = hasPermission("categories:delete");

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">NO</TableHead>
          <TableHead className="w-auto">NAMA KATEGORI</TableHead>
          <TableHead className="w-auto">DESKRIPSI</TableHead>
          <TableHead className="w-40 text-center">TANGGAL DIBUAT</TableHead>
          <TableHead className="w-28 text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="py-8 text-center text-slate-500 text-xs font-semibold">
              Memuat data kategori master...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : categories.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="py-8 text-center text-slate-500 italic text-xs">
              Belum ada master kategori terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          categories.map((cat, idx) => (
            <TableRow key={cat.id}>
              <TableCell className="text-center font-mono text-slate-500 font-medium text-xs">
                {idx + 1}
              </TableCell>
              <TableCell>
                <div className="font-bold text-navy-internity text-xs flex items-center gap-1.5">
                  <Tag size={14} className="text-teal-internity shrink-0" />
                  {cat.name}
                </div>
              </TableCell>
              <TableCell>
                {cat.description ? (
                  <span className="text-xs text-slate-500 line-clamp-2">{cat.description}</span>
                ) : (
                  <span className="text-xs text-slate-500/60 italic">-</span>
                )}
              </TableCell>
              <TableCell className="text-center">
                {cat.created_at ? (
                  <div className="inline-flex items-center gap-1 text-xs text-slate-500 font-mono">
                    <Calendar size={12} className="text-slate-500/70" />
                    {formatDate(cat.created_at)}
                  </div>
                ) : (
                  <span className="text-xs text-slate-500/60 italic">-</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <PermissionGate canAccess={canEdit}>
                    <Link href={`/dashboard/school/categories/${cat.id}/edit`}>
                      <Button variant="outline" size="icon-sm" title="Edit Kategori">
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </Link>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDeleteClick(cat)}
                      title="Hapus Kategori"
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

