"use client";

import React from "react";
import Link from "next/link";
import { Edit2, Trash2, Tag, BookOpen } from "lucide-react";

import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell 
} from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Category } from "@/types";

interface CategoryTableComponentProps {
  categories: Category[];
  isLoading: boolean;
  onMapClick: (category: Category) => void;
  onDeleteClick: (category: Category) => void;
  hasPermission: (perm: string) => boolean;
}

export default function CategoryTableComponent({
  categories,
  isLoading,
  onMapClick,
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
            <TableHead className="text-center">Jurusan Terhubung</TableHead>
            <TableHead className="w-36 text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-text-muted italic text-sm">
                Belum ada master kategori terdaftar.
              </TableCell>
            </TableRow>
          ) : (
            categories.map((cat, idx) => {
              const majorsCount = cat.majors_count || cat.majors?.length || 0;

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
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onMapClick(cat)}
                      className="gap-1.5 font-mono"
                    >
                      <BookOpen size={14} />
                      {majorsCount} Jurusan
                    </Button>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {canEdit && (
                        <Link href={`/dashboard/categories/${cat.id}/edit`}>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Edit Kategori"
                          >
                            <Edit2 size={15} className="text-blue" />
                          </Button>
                        </Link>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDeleteClick(cat)}
                          title="Hapus Kategori"
                        >
                          <Trash2 size={15} className="text-danger" />
                        </Button>
                      )}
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
