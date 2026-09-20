"use client";

import Link from "next/link";
import { Edit2, Trash2, Users as UsersIcon, Phone, MapPin } from "lucide-react";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import { AxiosError } from "axios";
import { Guardian, ApiErrorResponse } from "@/types";

interface GuardianTableComponentProps {
  guardians: Guardian[];
  isLoading: boolean;
  onViewStudents: (guardian: Guardian) => void;
  onDeleteClick: (guardian: Guardian) => void;
  hasPermission: (perm: string) => boolean;
  error?: AxiosError<ApiErrorResponse> | null;
}

export default function GuardianTableComponent({
  guardians,
  isLoading,
  onViewStudents,
  onDeleteClick,
  hasPermission,
  error,
}: GuardianTableComponentProps) {
  const canEdit = hasPermission("guardians:update");
  const canDelete = hasPermission("guardians:delete");

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader className="w-auto">
          <TableRow>
            <TableHead className="w-12 text-center">No</TableHead>
            <TableHead className="w-auto">Nama Wali / Orang Tua</TableHead>
            <TableHead className="w-auto">Hubungan & Kontak</TableHead>
            <TableHead className="w-auto">Alamat Tinggal</TableHead>
            <TableHead className="text-center">Siswa Bimbingan</TableHead>
            <TableHead className="w-32 text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-slate-500">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-internity border-t-transparent mb-2"></div>
                <p className="text-xs font-semibold">Memuat data wali murid...</p>
              </TableCell>
            </TableRow>
          ) : error ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-red-600 text-xs font-medium">
                {error.response?.data?.message || error.message || "Gagal memuat data."}
              </TableCell>
            </TableRow>
          ) : guardians.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-slate-500 italic text-sm">
                Belum ada data wali murid terdaftar.
              </TableCell>
            </TableRow>
          ) : (
            guardians.map((guardian, idx) => {
              const guardianName = guardian.full_name || "-";
              const guardianEmail = guardian.email || "-";
              const phone = guardian.phone_number || "-";
              const relationship = guardian.relationship || "Orang Tua / Wali";
              const address = guardian.address || "-";
              const studentsCount = guardian.students_count || 0;

              return (
                <TableRow key={guardian.id}>
                  <TableCell className="text-center font-mono text-xs text-slate-500 font-medium">{idx + 1}</TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <div className="font-bold text-navy-internity text-sm">{guardianName}</div>
                      <div className="text-xs font-mono text-slate-500">{guardianEmail}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5 text-xs text-navy-internity">
                      <div className="font-semibold text-teal-internity">{relationship}</div>
                      <div className="flex items-center gap-1 font-mono text-slate-500">
                        <Phone size={12} className="text-teal-internity" />
                        {phone}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-slate-500 max-w-xs truncate">
                    <div className="flex items-center gap-1">
                      <MapPin size={12} className="shrink-0 text-slate-500" />
                      <span className="truncate">{address}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onViewStudents(guardian)}
                      className="gap-1.5 font-mono cursor-pointer"
                    >
                      <UsersIcon size={14} className="text-teal-internity" />
                      {studentsCount} Siswa
                    </Button>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <PermissionGate canAccess={canEdit}>
                        <Link href={`/dashboard/school/guardians/${guardian.id}/edit`}>
                          <Button variant="outline" size="icon-sm" title="Edit Wali">
                            <Edit2 size={13} className="text-amber-500" />
                          </Button>
                        </Link>
                      </PermissionGate>
                      <PermissionGate canAccess={canDelete}>
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => onDeleteClick(guardian)}
                          title="Hapus Wali"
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
