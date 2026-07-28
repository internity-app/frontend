import React from "react";
import { InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2 } from "lucide-react";
import { PLACEMENT_STATUS_VARIANTS } from "@/constants";

interface PlacementsTableComponentProps {
  placements: InternshipPlacement[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (placement: InternshipPlacement) => void;
  onDelete: (id: number | string) => void;
  onDetail: (placement: InternshipPlacement) => void;
}

export function PlacementsTableComponent({
  placements,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onDetail,
}: PlacementsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa</TableHead>
          <TableHead>Perusahaan / Cabang</TableHead>
          <TableHead>Pembimbing Sekolah</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {placements.map((placement) => {
          const placementRecord = placement as unknown as Record<string, unknown>;
          const studentName = placement.student?.full_name || placement.student?.user?.full_name || (placementRecord.student_name as string) || "-";
          const supervisorName = (placement.school_supervisor as Record<string, unknown> | null)?.full_name as string || (placementRecord.advisor as Record<string, unknown>)?.name as string || "-";
          const variant = (PLACEMENT_STATUS_VARIANTS[placement.status] as "success" | "warning" | "danger" | "neutral") || "neutral";

          return (
            <TableRow key={placement.id}>
              <TableCell className="font-semibold text-zinc-900">
                {studentName}
              </TableCell>
              <TableCell>
                {placement.company?.name || "-"} {placement.company_branch?.name ? `(${placement.company_branch.name})` : ""}
              </TableCell>
              <TableCell>{supervisorName}</TableCell>
              <TableCell>
                <Badge variant={variant}>
                  {placement.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => onDetail(placement)}>
                    <Eye className="w-4 h-4 text-zinc-500" />
                  </Button>
                  {canUpdate && (
                    <Button variant="ghost" size="sm" onClick={() => onEdit(placement)}>
                      <Edit2 className="w-4 h-4 text-blue-600" />
                    </Button>
                  )}
                  {canDelete && (
                    <Button variant="ghost" size="sm" onClick={() => onDelete(placement.id)}>
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
