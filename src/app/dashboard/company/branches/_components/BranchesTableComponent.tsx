"use client";

import React from "react";
import { CompanyBranch } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, MapPin } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface BranchesTableComponentProps {
  branches: CompanyBranch[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (branchId: number) => void;
  onDelete: (branch: CompanyBranch) => void;
  onDetail: (branch: CompanyBranch) => void;
  getHolidayPolicyLabel: (policy: string) => string;
}

export function BranchesTableComponent({
  branches,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
  getHolidayPolicyLabel,
}: BranchesTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Kantor Cabang</TableHead>
          <TableHead>Alamat Lengkap</TableHead>
          <TableHead>Koordinat Geofence</TableHead>
          <TableHead>Radius Presensi</TableHead>
          <TableHead>Aturan Hari Libur</TableHead>
          <TableHead className="text-center">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-10 text-zinc-400 italic">
              Memuat data kantor cabang...
            </TableCell>
          </TableRow>
        ) : branches.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-10 text-zinc-400 italic">
              Belum ada data kantor cabang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          branches.map((branch: CompanyBranch) => (
            <TableRow key={branch.id}>
              <TableCell className="font-bold text-zinc-950">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-emerald-50 text-emerald-600 shrink-0">
                    <MapPin size={16} />
                  </div>
                  <span>{branch.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-zinc-700 max-w-xs truncate" title={branch.address}>
                {branch.address || "-"}
              </TableCell>
              <TableCell className="font-mono text-xs text-zinc-600">
                {branch.latitude && branch.longitude 
                  ? `${Number(branch.latitude).toFixed(6)}, ${Number(branch.longitude).toFixed(6)}` 
                  : "-"}
              </TableCell>
              <TableCell className="text-zinc-700 text-xs font-semibold">
                {branch.geofence_radius ? `${branch.geofence_radius} meter` : "-"}
              </TableCell>
              <TableCell className="text-zinc-700 text-xs">
                {getHolidayPolicyLabel(branch.holiday_policy)}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => onDetail(branch)}
                    title="Detail Kantor & Geofence"
                  >
                    <Eye size={13} />
                  </Button>
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(branch.id)}
                      title="Edit Kantor Cabang"
                    >
                      <Edit2 size={13} />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(branch)}
                      title="Hapus Kantor Cabang"
                    >
                      <Trash2 size={13} />
                    </Button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
