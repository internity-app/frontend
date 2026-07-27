import React from "react";
import { InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { UserCheck } from "lucide-react";

interface AllocationsTableComponentProps {
  allocations: InternshipPlacement[];
  canUpdate: boolean;
  onAllocate: (placement: InternshipPlacement) => void;
}

export function AllocationsTableComponent({
  allocations,
  canUpdate,
  onAllocate,
}: AllocationsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa PKL</TableHead>
          <TableHead>Cabang Perusahaan</TableHead>
          <TableHead>Pembimbing Lapangan (DUDI)</TableHead>
          <TableHead>Status Alokasi</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {allocations.map((placement) => (
          <TableRow key={placement.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              {placement.student?.user?.username || (placement as any).student_name || "-"}
            </TableCell>
            <TableCell>{placement.company_branch?.name || "Pusat / Main Branch"}</TableCell>
            <TableCell>
              {(placement as any).company_mentor?.name || (placement as any).mentor_name || (
                <span className="text-xs text-amber-600 font-medium bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded">Belum Dialokasikan</span>
              )}
            </TableCell>
            <TableCell>
              <Badge variant={placement.status === "Active" || placement.status === "Ongoing" ? "success" : "neutral"}>
                {placement.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              {canUpdate && (
                <Button variant="outline" size="sm" onClick={() => onAllocate(placement)}>
                  <UserCheck className="w-4 h-4 mr-1.5 text-blue-600" />
                  Alokasikan Pembimbing
                </Button>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
