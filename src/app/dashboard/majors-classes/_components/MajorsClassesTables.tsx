"use client";

import React from "react";
import { Major, ClassModel } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2 } from "lucide-react";

interface MajorsTableProps {
  majors: Major[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (major: Major) => void;
  onDelete: (id: number) => void;
  onDetail: (major: Major) => void;
}

export function MajorsTable({
  majors,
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
          <TableHead>Kode</TableHead>
          <TableHead>Nama Jurusan</TableHead>
          <TableHead>Jumlah Kelas</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {majors.map((major) => (
          <TableRow key={major.id}>
            <TableCell className="font-semibold">{major.code || "-"}</TableCell>
            <TableCell className="font-medium text-slate-900">{major.name}</TableCell>
            <TableCell>{((major as unknown) as Record<string, unknown>).classes_count as number || 0} Kelas</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(major)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(major)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(major.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

interface ClassesTableProps {
  classesList: ClassModel[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (cls: ClassModel) => void;
  onDelete: (id: number) => void;
}

export function ClassesTable({
  classesList,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: ClassesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Kelas</TableHead>
          <TableHead>Jurusan</TableHead>
          <TableHead>Wali Kelas</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {classesList.map((cls) => {
          const ht = cls.homeroom_teacher as Record<string, unknown> | undefined;
          const teacherName = (ht?.full_name as string) || (ht?.name as string) || "-";
          return (
            <TableRow key={cls.id}>
              <TableCell className="font-semibold text-slate-900">{cls.name}</TableCell>
              <TableCell>{cls.major?.name || "-"}</TableCell>
              <TableCell>{teacherName}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(cls)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(cls.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
