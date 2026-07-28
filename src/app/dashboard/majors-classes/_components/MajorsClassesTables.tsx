"use client";

import React from "react";
import { Major, ClassModel } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, BookOpen, Layers } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface MajorsTableProps {
  majors: Major[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (major: Major) => void;
  onDelete: (major: Major) => void;
  onDetail: (major: Major) => void;
}

export function MajorsTable({
  majors,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: MajorsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>NAMA JURUSAN / PROGRAM KEAHLIAN</TableHead>
          <TableHead>SINGKATAN / KODE</TableHead>
          <TableHead>JUMLAH KELAS</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Memuat data jurusan...
            </TableCell>
          </TableRow>
        ) : majors.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Belum ada data jurusan.
            </TableCell>
          </TableRow>
        ) : (
          majors.map((major: Major) => {
            const rec = (major as unknown) as Record<string, unknown>;
            const codeStr = (rec.code as string) || (rec.abbreviation as string) || major.name.substring(0, 4).toUpperCase();
            const classesCount = (rec.classes_count as number) || (rec.classes as unknown[])?.length || 0;

            return (
              <TableRow key={major.id}>
                <TableCell className="font-bold text-slate-900">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                      <BookOpen size={16} />
                    </div>
                    <span>{major.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant="neutral">
                    {codeStr}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-slate-700 font-medium">
                  {classesCount} Rombel Kelas
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1.5">
                    <Button variant="outline" size="icon-sm" onClick={() => onDetail(major)} title="Detail Jurusan">
                      <Eye size={14} />
                    </Button>
                    <PermissionGate canAccess={canUpdate}>
                      <Button variant="outline" size="icon-sm" onClick={() => onEdit(major)} title="Edit Jurusan">
                        <Edit2 size={14} />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button variant="danger" size="icon-sm" onClick={() => onDelete(major)} title="Hapus">
                        <Trash2 size={14} />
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

interface ClassesTableProps {
  classesList: ClassModel[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (classObj: ClassModel) => void;
  onDelete: (classObj: ClassModel) => void;
  onDetail: (classObj: ClassModel) => void;
}

export function ClassesTable({
  classesList,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: ClassesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>NAMA KELAS / ROMBEL</TableHead>
          <TableHead>JURUSAN</TableHead>
          <TableHead>TINGKAT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Memuat data rombel kelas...
            </TableCell>
          </TableRow>
        ) : classesList.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Belum ada data rombel kelas.
            </TableCell>
          </TableRow>
        ) : (
          classesList.map((cls: ClassModel) => {
            const rec = (cls as unknown) as Record<string, unknown>;
            const levelStr = String(cls.level || rec.grade || "XI");
            return (
              <TableRow key={cls.id}>
                <TableCell className="font-bold text-slate-900">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-indigo-50 text-indigo-600 shrink-0">
                      <Layers size={16} />
                    </div>
                    <span>{cls.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-slate-600 font-medium">
                  {cls.major?.name || "-"}
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant="neutral">
                    Tingkat {levelStr}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1.5">
                    <Button variant="outline" size="icon-sm" onClick={() => onDetail(cls)} title="Detail Kelas & Siswa">
                      <Eye size={14} />
                    </Button>
                    <PermissionGate canAccess={canUpdate}>
                      <Button variant="outline" size="icon-sm" onClick={() => onEdit(cls)} title="Edit Kelas">
                        <Edit2 size={14} />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button variant="danger" size="icon-sm" onClick={() => onDelete(cls)} title="Hapus Kelas">
                        <Trash2 size={14} />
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
