"use client";

import { AxiosError } from "axios";
import { WorkSchedule, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Clock } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface ShiftsTableComponentProps {
  shifts: WorkSchedule[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (id: number) => void;
  onDelete: (shift: WorkSchedule) => void;
  onDetail: (shift: WorkSchedule) => void;
  getBranchName: (branchId?: number | null) => string;
  getActiveDaysLabel: (shift: WorkSchedule) => string;
  formatTime: (time?: string) => string;
}

export function ShiftsTableComponent({
  shifts,
  isLoading,
  error,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
  getBranchName,
  getActiveDaysLabel,
  formatTime,
}: ShiftsTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">Nama Shift</TableHead>
          <TableHead className="w-auto">Kantor Cabang</TableHead>
          <TableHead className="w-auto">Batas Check-in</TableHead>
          <TableHead className="w-auto">Batas Check-out</TableHead>
          <TableHead className="w-auto">Toleransi Telat</TableHead>
          <TableHead className="w-auto">Hari Kerja</TableHead>
          <TableHead className="w-auto">Status</TableHead>
          <TableHead className="w-28 text-center">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-10 text-text-muted italic">
              Memuat data shift kerja...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : shifts.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-10 text-text-muted italic">
              Belum ada data shift kerja dikonfigurasi.
            </TableCell>
          </TableRow>
        ) : (
          shifts.map((shift: WorkSchedule) => (
            <TableRow key={shift.id}>
              <TableCell className="font-bold text-navy">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-teal/10 text-teal shrink-0">
                    <Clock size={16} />
                  </div>
                  <span>{shift.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-text-muted">{getBranchName(shift.company_branch_id)}</TableCell>
              <TableCell className="font-mono text-text-muted text-xs">
                {formatTime(shift.check_in_start)} s/d {formatTime(shift.check_in_end)}
              </TableCell>
              <TableCell className="font-mono text-text-muted text-xs">
                {formatTime(shift.check_out_start)} s/d {formatTime(shift.check_out_end)}
              </TableCell>
              <TableCell className="font-mono text-warning font-bold text-xs">
                {formatTime(shift.late_after)}
              </TableCell>
              <TableCell className="text-text-muted text-xs">{getActiveDaysLabel(shift)}</TableCell>
              <TableCell>
                <Badge variant={shift.is_active ? "success" : "neutral"}>
                  {shift.is_active ? "Aktif" : "Non-aktif"}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onDetail(shift)}
                    title="Detail Shift"
                  >
                    <Eye size={14} className="text-blue" />
                  </Button>
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(shift.id)}
                      title="Edit Shift Kerja"
                    >
                      <Edit2 size={14} className="text-amber" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(shift)}
                      title="Hapus Shift Kerja"
                    >
                      <Trash2 size={14} />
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
