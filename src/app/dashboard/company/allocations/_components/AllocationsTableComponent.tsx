"use client";

import React from "react";
import { InternshipPlacement, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";

import Button from "@/components/ui/Button";
import { MapPin, User, Edit2 } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface AllocationsTableComponentProps {
  allocations: InternshipPlacement[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate: boolean;
  onAllocate: (placement: InternshipPlacement) => void;
  getPlacementStatusBadge: (status?: string) => React.ReactNode;
}

export function AllocationsTableComponent({
  allocations,
  isLoading,
  error,
  canUpdate,
  onAllocate,
  getPlacementStatusBadge,
}: AllocationsTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">Nama Siswa</TableHead>
          <TableHead className="w-auto">NIS</TableHead>
          <TableHead className="w-auto">Kantor Cabang</TableHead>
          <TableHead className="w-auto">Pembimbing Lapangan</TableHead>
          <TableHead className="w-auto">Periode Magang</TableHead>
          <TableHead className="w-auto">Status</TableHead>
          <TableHead className="w-36 text-center">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-10 text-slate-500 italic">
              Memuat data alokasi siswa...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : allocations.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-10 text-slate-500 italic">
              Belum ada data penempatan siswa untuk kriteria ini.
            </TableCell>
          </TableRow>
        ) : (
          allocations.map((alloc: InternshipPlacement) => (
            <TableRow key={alloc.id}>
              <TableCell className="font-bold text-navy-internity">
                {alloc.student?.full_name || "-"}
              </TableCell>
              <TableCell className="font-mono text-slate-500 text-xs">
                {alloc.student?.student_number || "-"}
              </TableCell>
              <TableCell className="text-slate-500 text-xs">
                {alloc.company_branch ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-slate-500 shrink-0" />
                    {alloc.company_branch.name}
                  </span>
                ) : (
                  <span className="text-amber-500 font-medium">Belum dialokasikan</span>
                )}
              </TableCell>
              <TableCell className="text-slate-500 text-xs">
                {alloc.company_supervisor ? (
                  <span className="inline-flex items-center gap-1">
                    <User size={13} className="text-slate-500 shrink-0" />
                    {alloc.company_supervisor?.full_name ?? "Pembimbing"}
                  </span>
                ) : (
                  <span className="text-amber-500 font-medium">Belum ditunjuk</span>
                )}
              </TableCell>
              <TableCell className="text-slate-500 text-xs">
                {alloc.start_date} s/d {alloc.end_date}
              </TableCell>
              <TableCell>
                {getPlacementStatusBadge(alloc.status)}
              </TableCell>
              <TableCell className="text-center">
                <PermissionGate canAccess={canUpdate}>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => onAllocate(alloc)}
                    title="Edit Plotting"
                  >
                    <Edit2 size={13} className="text-amber-500" />
                  </Button>
                </PermissionGate>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
