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
  allClassesList?: ClassModel[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  selectedMajorId?: number | null;
  onSelectMajor?: (majorId: number) => void;
  onEdit: (major: Major) => void;
  onDelete: (major: Major) => void;
  onDetail: (major: Major) => void;
}

export function MajorsTable({
  majors,
  allClassesList = [],
  isLoading,
  canUpdate,
  canDelete,
  selectedMajorId,
  onSelectMajor,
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
            
            // Hitung jumlah kelas secara presisi dari allClassesList atau classes_count
            const countFromAllClasses = allClassesList.filter(c => Number(c.major_id || c.major?.id) === Number(major.id)).length;
            const classesCount = countFromAllClasses || (rec.classes_count as number) || (rec.classes as unknown[])?.length || 0;
            
            const isSelected = selectedMajorId === major.id;

            return (
              <TableRow
                key={major.id}
                onClick={() => onSelectMajor && onSelectMajor(major.id)}
                className={`cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-blue-50/80 hover:bg-blue-50 font-bold border-l-4 border-l-blue-600"
                    : "hover:bg-zinc-50/70"
                }`}
              >
                <TableCell className="font-bold text-slate-900">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-full shrink-0 ${isSelected ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600"}`}>
                      <BookOpen size={16} />
                    </div>
                    <span>{major.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant={isSelected ? "success" : "neutral"}>
                    {codeStr}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-slate-700 font-medium">
                  {classesCount} Kelas
                </TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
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
          <TableHead>NAMA KELAS</TableHead>
          <TableHead>JURUSAN</TableHead>
          <TableHead>TINGKAT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Memuat data kelas...
            </TableCell>
          </TableRow>
        ) : classesList.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Belum ada data kelas.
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
