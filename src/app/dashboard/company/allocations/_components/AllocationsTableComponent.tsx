"use client";

import React from "react";
import { InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { UserCheck, MapPin, User } from "lucide-react";

import PermissionGate from "@/components/auth/PermissionGate";

interface AllocationsTableComponentProps {
  allocations: InternshipPlacement[];
  isLoading: boolean;
  canUpdate: boolean;
  onAllocate: (placement: InternshipPlacement) => void;
  getPlacementStatusBadge: (status?: string) => React.ReactNode;
}

export function AllocationsTableComponent({
  allocations,
  isLoading,
  canUpdate,
  onAllocate,
  getPlacementStatusBadge,
}: AllocationsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Siswa</TableHead>
          <TableHead>NIS</TableHead>
          <TableHead>Kantor Cabang</TableHead>
          <TableHead>Pembimbing Lapangan</TableHead>
          <TableHead>Periode Magang</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-36 text-center">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-10 text-zinc-400 italic">
              Memuat data alokasi siswa...
            </TableCell>
          </TableRow>
        ) : allocations.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-10 text-zinc-400 italic">
              Belum ada data penempatan siswa untuk kriteria ini.
            </TableCell>
          </TableRow>
        ) : (
          allocations.map((alloc: InternshipPlacement) => (
            <TableRow key={alloc.id}>
              <TableCell className="font-bold text-zinc-950">
                {alloc.student?.full_name || "-"}
              </TableCell>
              <TableCell className="font-mono text-zinc-600 text-xs">
                {alloc.student?.student_number || "-"}
              </TableCell>
              <TableCell className="text-zinc-700 text-xs">
                {alloc.company_branch ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-zinc-400 shrink-0" />
                    {alloc.company_branch.name}
                  </span>
                ) : (
                  <span className="text-amber-600 font-medium">Belum dialokasikan</span>
                )}
              </TableCell>
              <TableCell className="text-zinc-700 text-xs">
                {alloc.company_supervisor ? (
                  <span className="inline-flex items-center gap-1">
                    <User size={13} className="text-zinc-400 shrink-0" />
                    {((alloc.company_supervisor as Record<string, unknown> | null)?.full_name as string) ?? "Pembimbing"}
                  </span>
                ) : (
                  <span className="text-amber-600 font-medium">Belum ditunjuk</span>
                )}
              </TableCell>
              <TableCell className="text-zinc-600 text-xs">
                {alloc.start_date} s/d {alloc.end_date}
              </TableCell>
              <TableCell>
                {getPlacementStatusBadge(alloc.status)}
              </TableCell>
              <TableCell className="text-center">
                <PermissionGate canAccess={canUpdate}>
                  <Button
                    variant="solid"
                    size="sm"
                    onClick={() => onAllocate(alloc)}
                    className="flex items-center gap-1 text-xs mx-auto"
                  >
                    <UserCheck size={13} />
                    Plotting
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
