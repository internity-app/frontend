"use client";

import React from "react";
import { InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Award, CheckCircle2 } from "lucide-react";

interface GraduationTableComponentProps {
  placements: InternshipPlacement[];
  isLoading: boolean;
  canUpdate: boolean;
  onReview: (placement: InternshipPlacement) => void;
}

export function GraduationTableComponent({
  placements,
  canUpdate,
  onReview,
}: GraduationTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa</TableHead>
          <TableHead>Perusahaan PKL</TableHead>
          <TableHead>Status PKL</TableHead>
          <TableHead className="text-right">Kelulusan & Sertifikat</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {placements.map((placement) => (
          <TableRow key={placement.id}>
            <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
              {placement.student?.user?.username || (placement as any).student_name || "-"}
            </TableCell>
            <TableCell>{placement.company?.name || "-"}</TableCell>
            <TableCell>
              <Badge variant={placement.status === "Completed" ? "success" : "neutral"}>
                {placement.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              {canUpdate && (
                <Button variant="outline" size="sm" onClick={() => onReview(placement)}>
                  <Award className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Review Kelulusan
                </Button>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
