"use client";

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
  selectedMajorId?: number | null;
  onSelectMajor?: (majorId: number) => void;
  onEdit: (major: Major) => void;
  onDelete: (major: Major) => void;
  onDetail: (major: Major) => void;
}

export function MajorsTable({
  majors,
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
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">PROGRAM KEAHLIAN</TableHead>
          <TableHead className="w-auto">KODE</TableHead>
          <TableHead className="w-auto">KEPALA JURUSAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-500 text-xs font-semibold">
              Memuat data jurusan...
            </TableCell>
          </TableRow>
        ) : majors.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-500 text-xs italic">
              Belum ada data jurusan.
            </TableCell>
          </TableRow>
        ) : (
          majors.map((major: Major) => {
            const codeStr = major.code || major.name.substring(0, 4).toUpperCase();
            
            const headName = (major.head_of_major as { full_name?: string })?.full_name || "-";
            const isSelected = selectedMajorId === major.id;

            return (
              <TableRow
                key={major.id}
                onClick={() => onSelectMajor && onSelectMajor(major.id)}
                className={`cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-teal-internity/10 hover:bg-teal-internity/15 font-bold border-l-4 border-l-teal-internity"
                    : "hover:bg-slate-50"
                }`}
              >
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-full shrink-0 ${isSelected ? "bg-teal-internity text-white" : "bg-teal-internity/10 text-teal-internity"}`}>
                      <BookOpen size={16} />
                    </div>
                    <span className="text-xs font-bold text-navy-internity">{major.name}</span>
                  </div>
                </TableCell>

                <TableCell className="text-xs">
                  <Badge variant={isSelected ? "success" : "neutral"}>
                    <span className="font-mono font-semibold">{codeStr}</span>
                  </Badge>
                </TableCell>

                <TableCell className="text-xs text-slate-500 font-medium">
                  {headName}
                </TableCell>

                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end items-center gap-1.5">
                    <Button variant="ghost" size="icon-sm" onClick={() => onDetail(major)} title="Detail Jurusan">
                      <Eye size={14} className="text-blue-700" />
                    </Button>
                    <PermissionGate canAccess={canUpdate}>
                      <Button variant="outline" size="icon-sm" onClick={() => onEdit(major)} title="Edit Jurusan">
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button variant="danger" size="icon-sm" onClick={() => onDelete(major)} title="Hapus Jurusan">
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
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">NAMA KELAS</TableHead>
          <TableHead className="w-auto">JURUSAN</TableHead>
          <TableHead className="w-auto">TINGKAT</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-500 text-xs font-semibold">
              Memuat data kelas...
            </TableCell>
          </TableRow>
        ) : classesList.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-500 text-xs italic">
              Belum ada data kelas.
            </TableCell>
          </TableRow>
        ) : (
          classesList.map((cls: ClassModel) => {
            const levelStr = String(cls.level || "XI");
            return (
              <TableRow key={cls.id}>
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
                      <Layers size={16} />
                    </div>
                    <span className="text-xs font-bold text-navy-internity">{cls.name}</span>
                  </div>
                </TableCell>

                <TableCell className="text-xs text-slate-500 font-medium">
                  {cls.major?.name || "-"}
                </TableCell>

                <TableCell className="text-xs">
                  <Badge variant="neutral">
                    <span className="font-mono text-xs font-semibold">Tingkat {levelStr}</span>
                  </Badge>
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex justify-end items-center gap-1.5">
                    <Button variant="ghost" size="icon-sm" onClick={() => onDetail(cls)} title="Detail Kelas & Siswa">
                      <Eye size={14} className="text-blue-700" />
                    </Button>
                    <PermissionGate canAccess={canUpdate}>
                      <Button variant="outline" size="icon-sm" onClick={() => onEdit(cls)} title="Edit Kelas">
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button variant="danger" size="icon-sm" onClick={() => onDelete(cls)} title="Hapus Kelas">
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
