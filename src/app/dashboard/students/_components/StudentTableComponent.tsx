"use client";

import Link from "next/link";
import { Edit2, Trash2, User as UserIcon } from "lucide-react";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { Student } from "@/types";

interface StudentTableComponentProps {
  students: Student[];
  isLoading: boolean;
  onDeleteClick: (student: Student) => void;
  hasPermission: (perm: string) => boolean;
}

export default function StudentTableComponent({
  students,
  isLoading,
  onDeleteClick,
  hasPermission,
}: StudentTableComponentProps) {
  const canEdit = hasPermission("students:update");
  const canDelete = hasPermission("students:delete");

  const getStatusBadge = (status?: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return <Badge variant="success">Aktif</Badge>;
      case "graduated":
        return <Badge variant="info">Lulus</Badge>;
      case "transferred":
        return <Badge variant="warning">Pindah</Badge>;
      case "dropped":
        return <Badge variant="danger">Keluar</Badge>;
      default:
        return <Badge variant="neutral">{status || "Aktif"}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal border-t-transparent mb-2"></div>
        <p className="text-xs font-semibold">Memuat data siswa...</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-center">No</TableHead>
            <TableHead>NIS / NISN</TableHead>
            <TableHead>Nama Siswa & Email</TableHead>
            <TableHead>Kelas & Jurusan</TableHead>
            <TableHead>Orang Tua / Wali</TableHead>
            <TableHead className="text-center">Status PKL</TableHead>
            <TableHead className="w-32 text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-8 text-center text-text-muted italic text-sm">
                Belum ada data siswa terdaftar.
              </TableCell>
            </TableRow>
          ) : (
            students.map((student, idx) => {
              const studentName = student.full_name || student.user?.full_name || "Siswa #" + student.id;
              const studentEmail = student.email || student.user?.email || "-";
              const className = student.class?.name || (student.class_id ? `Kelas #${student.class_id}` : "-");
              const majorName = student.class?.major?.name || student.class?.major?.code || student.major?.name || student.major?.code || "";
              const guardianName = student.guardian?.full_name || student.guardian?.user?.full_name || "-";

              return (
                <TableRow key={student.id}>
                  <TableCell className="text-center font-mono text-xs text-text-muted font-medium">{idx + 1}</TableCell>
                  <TableCell className="font-mono font-bold text-xs text-navy">{student.student_number}</TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <div className="font-bold text-navy text-sm flex items-center gap-1.5">
                        <UserIcon size={14} className="text-teal" />
                        {studentName}
                      </div>
                      <div className="text-xs font-mono text-text-muted">{studentEmail}</div>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-navy text-xs">
                    <div>{className}</div>
                    {majorName && <div className="text-xs font-semibold text-teal">{majorName}</div>}
                  </TableCell>
                  <TableCell className="text-xs text-text-muted">{guardianName}</TableCell>
                  <TableCell className="text-center">{getStatusBadge(student.status)}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <PermissionGate canAccess={canEdit}>
                        <Link href={`/dashboard/students/${student.id}/edit`}>
                          <Button variant="outline" size="icon-sm" title="Edit Siswa">
                            <Edit2 size={13} className="text-amber" />
                          </Button>
                        </Link>
                      </PermissionGate>
                      <PermissionGate canAccess={canDelete}>
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => onDeleteClick(student)}
                          title="Hapus Siswa"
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
    </div>
  );
}
