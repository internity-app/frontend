"use client";

import React from "react";
import { AcademicYear, InternshipPeriod } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2 } from "lucide-react";

interface AcademicYearTableProps {
  years: AcademicYear[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (year: AcademicYear) => void;
  onDelete: (id: number | string) => void;
  onDetail: (year: AcademicYear) => void;
}

export function AcademicYearTable({
  years,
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
          <TableHead>Tahun Ajaran</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Jumlah Periode</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {years.map((year) => (
          <TableRow key={year.id}>
            <TableCell className="font-semibold text-slate-900">{year.name}</TableCell>
            <TableCell>
              <Badge variant={year.is_active ? "success" : "neutral"}>
                {year.is_active ? "Aktif" : "Tidak Aktif"}
              </Badge>
            </TableCell>
            <TableCell>{((year as unknown) as Record<string, unknown>).internship_periods_count as number || (((year as unknown) as Record<string, unknown>).internship_periods as unknown[])?.length || 0} Periode</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(year)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(year)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(year.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

interface InternshipPeriodTableProps {
  periods: InternshipPeriod[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (period: InternshipPeriod) => void;
  onDelete: (id: number | string) => void;
  onDetail: (period: InternshipPeriod) => void;
}

export function InternshipPeriodTable({
  periods,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: InternshipPeriodTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Periode</TableHead>
          <TableHead>Tahun Ajaran</TableHead>
          <TableHead>Tanggal Pelaksanaan</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {periods.map((period) => (
          <TableRow key={period.id}>
            <TableCell className="font-semibold text-slate-900">{period.name}</TableCell>
            <TableCell>{period.academic_year?.name || "-"}</TableCell>
            <TableCell className="text-xs text-slate-500">
              {period.start_date} s/d {period.end_date}
            </TableCell>
            <TableCell>
              <Badge variant={period.is_active ? "success" : "neutral"}>
                {period.is_active ? "Aktif" : "Tidak Aktif"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onDetail(period)}>
                  <Eye className="w-4 h-4 text-slate-500" />
                </Button>
                {canUpdate && (
                  <Button variant="ghost" size="sm" onClick={() => onEdit(period)}>
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </Button>
                )}
                {canDelete && (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(period.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
