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
        {allocations.map((placement) => {
          const rec = (placement as unknown) as Record<string, unknown>;
          const mentorObj = rec.company_supervisor as Record<string, unknown> | undefined;
          const mentorUser = mentorObj?.user as Record<string, unknown> | undefined;
          const mentorName = (mentorObj?.full_name as string) || (mentorUser?.full_name as string) || (mentorUser?.name as string) || (rec.mentor_name as string);

          return (
            <TableRow key={placement.id}>
              <TableCell className="font-semibold text-slate-900">
                {placement.student?.full_name || placement.student?.user?.username || (rec.student_name as string) || "-"}
              </TableCell>
              <TableCell>{placement.company_branch?.name || "Pusat / Main Branch"}</TableCell>
              <TableCell>
                {mentorName || (
                  <span className="text-xs text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded">Belum Dialokasikan</span>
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
          );
        })}
      </TableBody>
    </Table>
  );
}
