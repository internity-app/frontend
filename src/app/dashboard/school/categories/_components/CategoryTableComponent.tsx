"use client";

import Link from "next/link";
import { Edit2, Trash2, Tag, BookOpen, Building2 } from "lucide-react";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PermissionGate from "@/components/auth/PermissionGate";
import { AxiosError } from "axios";
import { Category, ApiErrorResponse } from "@/types";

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
          <TableHead className="w-auto">SLUG</TableHead>
          <TableHead className="w-auto">NAMA KATEGORI & DESKRIPSI</TableHead>
          <TableHead className="text-center">JURUSAN</TableHead>
          <TableHead className="text-center">PERUSAHAAN</TableHead>
          <TableHead className="w-28 text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="py-8 text-center text-text-muted text-xs font-semibold">
              Memuat data kategori master...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : categories.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="py-8 text-center text-text-muted italic text-xs">
              Belum ada master kategori terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          categories.map((cat, idx) => {
            const majors = cat.majors || [];
            const companiesCount = cat.companies_count || cat.companies?.length || 0;

            return (
              <TableRow key={cat.id}>
                <TableCell className="text-center font-mono text-text-muted font-medium text-xs">
                  {idx + 1}
                </TableCell>
                <TableCell className="font-mono text-xs font-semibold text-teal">
                  {cat.slug || `-`}
                </TableCell>
                <TableCell>
                  <div className="space-y-0.5">
                    <div className="font-bold text-navy text-xs flex items-center gap-1.5">
                      <Tag size={14} className="text-teal" />
                      {cat.name}
                    </div>
                    {cat.description && (
                      <div className="text-xs text-text-muted">{cat.description}</div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant="neutral">
                    <span className="font-mono text-xs font-semibold flex items-center justify-center gap-1">
                      <BookOpen size={13} className="text-teal" />
                      {majors.length} Jurusan
                    </span>
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <div className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted font-mono">
                    <Building2 size={13} className="text-text-muted" />
                    {companiesCount} Perusahaan
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <PermissionGate canAccess={canEdit}>
                      <Link href={`/dashboard/school/categories/${cat.id}/edit`}>
                        <Button variant="outline" size="icon-sm" title="Edit Kategori">
                          <Edit2 size={13} className="text-amber" />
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
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
