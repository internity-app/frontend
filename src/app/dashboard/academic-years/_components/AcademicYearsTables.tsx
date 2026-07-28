"use client";

import React from "react";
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
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>TAHUN AJARAN</TableHead>
          <TableHead>STATUS</TableHead>
          <TableHead>JUMLAH PERIODE</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Memuat data tahun ajaran...
            </TableCell>
          </TableRow>
        ) : years.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-slate-400 text-xs">
              Belum ada tahun ajaran terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          years.map((year: AcademicYear) => (
            <TableRow key={year.id}>
              <TableCell className="font-bold text-slate-900">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                    <Calendar size={16} />
                  </div>
                  <span>{year.name}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={year.is_active ? "success" : "neutral"}>
                  {year.is_active ? "Aktif" : "Tidak Aktif"}
                </Badge>
              </TableCell>
              <TableCell className="text-xs text-slate-700 font-medium">
                {((year as unknown) as Record<string, unknown>).internship_periods_count as number || (((year as unknown) as Record<string, unknown>).internship_periods as unknown[])?.length || 0} Periode Magang
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1.5">
                  <Button variant="outline" size="icon-sm" onClick={() => onDetail(year)} title="Detail & Periode">
                    <Eye size={14} />
                  </Button>
                  <PermissionGate canAccess={canUpdate}>
                    <Button variant="outline" size="icon-sm" onClick={() => onEdit(year)} title="Edit Tahun Ajaran">
                      <Edit2 size={14} />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button variant="danger" size="icon-sm" onClick={() => onDelete(year)} title="Hapus">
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

interface InternshipPeriodTableProps {
  periods: InternshipPeriod[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (period: InternshipPeriod) => void;
  onDelete: (period: InternshipPeriod) => void;
}

export function InternshipPeriodTable({
  periods,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: InternshipPeriodTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>NAMA PERIODE</TableHead>
          <TableHead>TAHUN AJARAN</TableHead>
          <TableHead>DURASI PELAKSANAAN</TableHead>
          <TableHead>STATUS</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-400 text-xs">
              Memuat periode magang...
            </TableCell>
          </TableRow>
        ) : periods.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-400 text-xs">
              Belum ada periode magang terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          periods.map((period: InternshipPeriod) => {
            const rec = (period as unknown) as Record<string, unknown>;
            const titleStr = (rec.title as string) || period.name || "Periode Gelombang";
            return (
              <TableRow key={period.id}>
                <TableCell className="font-bold text-slate-900">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-emerald-50 text-emerald-600 shrink-0">
                      <Clock size={16} />
                    </div>
                    <span>{titleStr}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-slate-600 font-medium">
                  {period.academic_year?.name || "-"}
                </TableCell>
                <TableCell className="text-xs text-slate-700">
                  {period.start_date || "-"} s/d {period.end_date || "-"}
                </TableCell>
                <TableCell>
                  <Badge variant={period.is_active ? "success" : "neutral"}>
                    {period.is_active ? "Aktif" : "Selesai"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1.5">
                    <PermissionGate canAccess={canUpdate}>
                      <Button variant="outline" size="icon-sm" onClick={() => onEdit(period)} title="Edit Periode">
                        <Edit2 size={14} />
                      </Button>
                    </PermissionGate>
                    <PermissionGate canAccess={canDelete}>
                      <Button variant="danger" size="icon-sm" onClick={() => onDelete(period)} title="Hapus Periode">
                        <Trash2 size={14} />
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
