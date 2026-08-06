"use client";

import Link from "next/link";
import { Edit2, Trash2, Users, Phone, MapPin } from "lucide-react";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { Guardian } from "@/types";

interface GuardianTableComponentProps {
  guardians: Guardian[];
  isLoading: boolean;
  onViewStudents: (guardian: Guardian) => void;
  onDeleteClick: (guardian: Guardian) => void;
  hasPermission: (perm: string) => boolean;
}

export default function GuardianTableComponent({
  guardians,
  isLoading,
  onViewStudents,
  onDeleteClick,
  hasPermission,
}: GuardianTableComponentProps) {
  const canEdit = hasPermission("guardians:update");
  const canDelete = hasPermission("guardians:delete");

  if (isLoading) {
    return (
      <div className="p-8 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat data wali murid...</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-center">No</TableHead>
            <TableHead>Nama Wali / Orang Tua</TableHead>
            <TableHead>Hubungan & Kontak</TableHead>
            <TableHead>Alamat Tinggal</TableHead>
            <TableHead className="text-center">Siswa Bimbingan</TableHead>
            <TableHead className="w-32 text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {guardians.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-text-muted italic text-sm">
                Belum ada data wali murid terdaftar.
              </TableCell>
            </TableRow>
          ) : (
            guardians.map((guardian, idx) => {
              const guardianName = guardian.full_name || guardian.user?.full_name || "Wali #" + guardian.id;
              const guardianEmail = guardian.email || guardian.user?.email || "-";
              const phone = guardian.phone_number || guardian.user?.phone_number || "-";
              const relationship = guardian.relationship || "Orang Tua / Wali";
              const address = guardian.address || "-";
              const studentsCount = guardian.students_count || guardian.students?.length || 0;

              return (
                <TableRow key={guardian.id}>
                  <TableCell className="text-center font-mono text-text-muted font-medium">{idx + 1}</TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <div className="font-bold text-navy">{guardianName}</div>
                      <div className="text-xs text-text-muted">{guardianEmail}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5 text-xs text-navy">
                      <div className="font-semibold text-primary">{relationship}</div>
                      <div className="flex items-center gap-1 text-text-muted">
                        <Phone size={12} />
                        {phone}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-text-muted max-w-xs truncate">
                    <div className="flex items-center gap-1">
                      <MapPin size={12} className="shrink-0 text-text-muted" />
                      <span className="truncate">{address}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onViewStudents(guardian)}
                      className="gap-1.5 font-mono"
                    >
                      <Users size={14} />
                      {studentsCount} Siswa
                    </Button>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <PermissionGate canAccess={canEdit}>
                        <Link href={`/dashboard/guardians/${guardian.id}/edit`}>
                          <Button variant="ghost" size="icon-sm" title="Edit Wali">
                            <Edit2 size={15} className="text-blue" />
                          </Button>
                        </Link>
                      </PermissionGate>
                      <PermissionGate canAccess={canDelete}>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDeleteClick(guardian)}
                          title="Hapus Wali"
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
