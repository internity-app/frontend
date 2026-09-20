"use client";

import { AcademicYear, InternshipPeriod } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Calendar, Clock } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface AcademicYearTableProps {
  years: AcademicYear[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (year: AcademicYear) => void;
  onDelete: (year: AcademicYear) => void;
  onDetail: (year: AcademicYear) => void;
}

export function AcademicYearTable({
  years,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: AcademicYearTableProps) {
  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-internity border-t-transparent mb-2"></div>
        <p className="text-xs font-semibold">Memuat data tahun ajaran...</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">Tahun Ajaran</TableHead>
          <TableHead className="w-auto">Status Keaktifan</TableHead>
          <TableHead className="text-center w-28">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {years.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-500 italic text-xs">
              Belum ada tahun ajaran terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          years.map((year: AcademicYear, idx: number) => (
            <TableRow key={year.id}>
              <TableCell className="text-center w-12 font-mono text-xs text-slate-500 font-medium">
                {idx + 1}
              </TableCell>
              <TableCell className="font-bold text-navy-internity">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
                    <Calendar size={16} />
                  </div>
                  <span className="font-mono text-xs">{year.name}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={year.is_active ? "success" : "neutral"}>
                  {year.is_active ? "Aktif" : "Tidak Aktif"}
                </Badge>
              </TableCell>
              <TableCell className="text-center">
                <div className="flex justify-center gap-1.5">
                  <Button variant="ghost" size="icon-sm" onClick={() => onDetail(year)} title="Detail & Periode">
                    <Eye size={14} className="text-blue-700" />
                  </Button>
                  <PermissionGate canAccess={canUpdate}>
                    <Button variant="outline" size="icon-sm" onClick={() => onEdit(year)} title="Edit Tahun Ajaran">
                      <Edit2 size={13} className="text-amber-500" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button variant="danger" size="icon-sm" onClick={() => onDelete(year)} title="Hapus Tahun Ajaran">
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

interface InternshipPeriodTableProps {
  periods: InternshipPeriod[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (period: InternshipPeriod) => void;
  onDelete: (period: InternshipPeriod) => void;
  onDetail?: (period: InternshipPeriod) => void;
}

export function InternshipPeriodTable({
  periods,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: InternshipPeriodTableProps) {
  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-internity border-t-transparent mb-2"></div>
        <p className="text-xs font-semibold">Memuat periode magang...</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-auto">Nama Periode PKL</TableHead>
          <TableHead className="w-auto">Tahun Ajaran</TableHead>
          <TableHead className="w-auto">Durasi Pelaksanaan</TableHead>
          <TableHead className="w-auto">Status</TableHead>
          <TableHead className="text-center w-28">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {periods.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-slate-500 italic text-xs">
              Belum ada periode magang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          periods.map((period: InternshipPeriod, idx: number) => {
            const titleStr = period.name || "Periode Gelombang";
            return (
              <TableRow key={period.id}>
                <TableCell className="text-center w-12 font-mono text-xs text-slate-500 font-medium">
                  {idx + 1}
                </TableCell>
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
                      <Clock size={16} />
                    </div>
                    <span className="text-xs">{titleStr}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-slate-500 font-mono">
                  {period.academic_year?.name || "-"}
                </TableCell>
                <TableCell className="text-xs text-slate-500 font-mono">
                  {period.start_date || "-"} s/d {period.end_date || "-"}
                </TableCell>
                <TableCell>
                  <Badge variant={period.is_active ? "success" : "neutral"}>
                    {period.is_active ? "Aktif" : "Tidak Aktif"}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex justify-center gap-1.5">
                    {onDetail && (
                      <Button variant="ghost" size="icon-sm" onClick={() => onDetail(period)} title="Detail Periode">
                        <Eye size={14} className="text-blue-700" />
                      </Button>
                    )}
                    <PermissionGate canAccess={canUpdate}>
                      <Button variant="outline" size="icon-sm" onClick={() => onEdit(period)} title="Edit Periode">
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button variant="danger" size="icon-sm" onClick={() => onDelete(period)} title="Hapus Periode">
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
