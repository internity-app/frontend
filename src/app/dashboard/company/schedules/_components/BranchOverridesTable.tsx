import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, CalendarX2 } from "lucide-react";
import { BranchOverride } from "@/types";
import { formatDateWithDay } from "@/lib/utils";

interface Props {
  data: BranchOverride[];
  isLoading: boolean;
  onEdit: (item: BranchOverride) => void;
  onDelete: (item: BranchOverride) => void;
  canUpdate: boolean;
  canDelete: boolean;
}

export function BranchOverridesTable({
  data,
  isLoading,
  onEdit,
  onDelete,
  canUpdate,
  canDelete,
}: Props) {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8 bg-white border border-slate-200 rounded-lg shadow-sm">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 flex flex-col items-center justify-center text-center shadow-sm">
        <div className="bg-slate-50 p-4 rounded-full mb-4">
          <CalendarX2 className="text-slate-500" size={32} />
        </div>
        <p className="text-navy-internity font-bold mb-1">Belum ada pengecualian jadwal</p>
        <p className="text-sm text-slate-500">
          Tambahkan libur atau hari kerja khusus untuk cabang perusahaan.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
      <Table>
        <TableHeader className="w-auto">
          <TableRow>
            <TableHead className="w-12 text-center">No</TableHead>
            <TableHead className="w-auto">Cabang</TableHead>
            <TableHead className="w-auto">Tanggal Mulai</TableHead>
            <TableHead className="w-auto">Tanggal Selesai</TableHead>
            <TableHead className="w-auto">Tipe</TableHead>
            <TableHead className="w-auto">Catatan</TableHead>
            {(canUpdate || canDelete) && <TableHead className="text-right w-24">Aksi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item, idx) => (
            <TableRow key={item.id}>
              <TableCell className="text-center text-slate-500 font-mono">{idx + 1}</TableCell>
              <TableCell className="font-medium text-navy-internity">{item.branch_name}</TableCell>
              <TableCell className="font-mono text-xs">{formatDateWithDay(item.start_date)}</TableCell>
              <TableCell className="font-mono text-xs">{formatDateWithDay(item.end_date)}</TableCell>
              <TableCell>
                <Badge variant={item.override_type === "Holiday" ? "danger" : "info"}>
                  {item.override_type === "Holiday" ? "Libur" : "Hari Kerja"}
                </Badge>
              </TableCell>
              <TableCell className="max-w-50 truncate text-slate-500" title={item.notes || "-"}>
                {item.notes || "-"}
              </TableCell>
              {(canUpdate || canDelete) && (
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {canUpdate && (
                      <Button variant="outline" size="icon-sm" onClick={() => onEdit(item)} title="Edit Pengecualian">
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    )}
                    {canDelete && (
                      <Button variant="danger" size="icon-sm" onClick={() => onDelete(item)} title="Hapus Pengecualian">
                        <Trash2 size={13} />
                      </Button>
                    )}
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
