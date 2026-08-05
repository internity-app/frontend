"use client";

import Link from "next/link";
import { Edit2, Trash2, Tag, BookOpen, Building2 } from "lucide-react";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PermissionGate from "@/components/auth/PermissionGate";
import { Category } from "@/types";

interface CategoryTableComponentProps {
  categories: Category[];
  isLoading: boolean;
  onDeleteClick: (category: Category) => void;
  hasPermission: (perm: string) => boolean;
}

export default function CategoryTableComponent({
  categories,
  isLoading,
  onDeleteClick,
  hasPermission,
}: CategoryTableComponentProps) {
  const canEdit = hasPermission("categories:update");
  const canDelete = hasPermission("categories:delete");

  if (isLoading) {
    return (
      <div className="p-8 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat data kategori master...</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-center">No</TableHead>
            <TableHead>Slug Kategori</TableHead>
            <TableHead>Nama Kategori Sektor & Deskripsi</TableHead>
            <TableHead>Jurusan Terhubung</TableHead>
            <TableHead className="text-center">Perusahaan Mitra</TableHead>
            <TableHead className="w-28 text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-text-muted italic text-sm">
                Belum ada master kategori terdaftar.
              </TableCell>
            </TableRow>
          ) : (
            categories.map((cat, idx) => {
              const majors = cat.majors || [];
              const companiesCount = cat.companies_count || cat.companies?.length || 0;

              return (
                <TableRow key={cat.id}>
                  <TableCell className="text-center font-mono text-text-muted font-medium">{idx + 1}</TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-primary">{cat.slug || `-`}</TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <div className="font-bold text-navy flex items-center gap-1.5">
                        <Tag size={14} className="text-primary" />
                        {cat.name}
                      </div>
                      {cat.description && (
                        <div className="text-xs text-text-muted">{cat.description}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="info" className="gap-1 font-mono bg-primary/5 text-primary border-primary/20">
                      <BookOpen size={13} />
                      {majors.length} Jurusan
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted">
                      <Building2 size={13} className="text-zinc-500" />
                      {companiesCount} Mitra
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <PermissionGate canAccess={canEdit}>
                        <Link href={`/dashboard/categories/${cat.id}/edit`}>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Edit Kategori"
                          >
                            <Edit2 size={15} className="text-blue" />
                          </Button>
                        </Link>
                      </PermissionGate>
                      <PermissionGate canAccess={canDelete}>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDeleteClick(cat)}
                          title="Hapus Kategori"
                        >
                          <Trash2 size={15} className="text-danger" />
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
    </div>
  );
}
