"use client";

import { CompanyBranch, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, MapPin } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface BranchesTableComponentProps {
  branches: CompanyBranch[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (branchId: number) => void;
  onDelete: (branch: CompanyBranch) => void;
  onDetail: (branch: CompanyBranch) => void;
  onGeofence: (branchId: number) => void;
  getHolidayPolicyLabel: (policy: string) => string;
}

export function BranchesTableComponent({
  branches,
  isLoading,
  error,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
  onGeofence,
  getHolidayPolicyLabel,
}: BranchesTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">Nama Kantor Cabang</TableHead>
          <TableHead className="w-auto">Alamat Lengkap</TableHead>
          <TableHead className="w-auto">Koordinat Geofence (Legacy)</TableHead>
          <TableHead className="w-auto">Radius Presensi (Legacy)</TableHead>
          <TableHead className="w-auto">Aturan Hari Libur</TableHead>
          <TableHead className="text-center">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-10 text-slate-500 italic">
              Memuat data kantor cabang...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : branches.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-10 text-slate-500 italic">
              Belum ada data kantor cabang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          branches.map((branch: CompanyBranch) => (
            <TableRow key={branch.id}>
              <TableCell className="font-bold text-navy-internity">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-teal-internity/10 text-teal-internity shrink-0">
                    <MapPin size={16} />
                  </div>
                  <span>{branch.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-slate-500 max-w-xs truncate" title={branch.address || undefined}>
                {branch.address || "-"}
              </TableCell>
              <TableCell className="font-mono text-xs text-slate-500">
                {branch.latitude && branch.longitude 
                  ? `${Number(branch.latitude).toFixed(6)}, ${Number(branch.longitude).toFixed(6)}` 
                  : "-"}
              </TableCell>
              <TableCell className="text-slate-500 text-xs font-semibold">
                {branch.geofence_radius ? `${branch.geofence_radius} meter` : "-"}
              </TableCell>
              <TableCell className="text-slate-500 text-xs">
                {getHolidayPolicyLabel(branch.holiday_policy || "")}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onGeofence(branch.id)}
                    title="Kelola Titik Geofence"
                  >
                    <MapPin size={13} className="text-teal-internity" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onDetail(branch)}
                    title="Detail Kantor"
                  >
                    <Eye size={14} className="text-blue-700" />
                  </Button>
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(branch.id)}
                      title="Edit Kantor Cabang"
                    >
                      <Edit2 size={13} className="text-amber-500" />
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
