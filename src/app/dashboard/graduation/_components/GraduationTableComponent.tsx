"use client";

import React from "react";
import { InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Archive, CheckCircle2, FileText } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface GraduationTableComponentProps {
  placements: InternshipPlacement[];
  isLoading: boolean;
  selectedPlacement: InternshipPlacement | null;
  onSelectPlacement: (placement: InternshipPlacement) => void;
  canUpdate?: boolean;
}

export function GraduationTableComponent({
  placements,
  isLoading,
  selectedPlacement,
  onSelectPlacement,
  canUpdate = false,
}: GraduationTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>SISWA & NIS</TableHead>
          <TableHead>PERUSAHAAN MITRA & PERIODE</TableHead>
          <TableHead>STATUS PENEMPATAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-zinc-400 text-xs">
              Memuat data penempatan siswa...
            </TableCell>
          </TableRow>
        ) : placements.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-zinc-400 text-xs">
              Belum ada data penempatan siswa yang sesuai.
            </TableCell>
          </TableRow>
        ) : (
          placements.map((p) => {
            const isSelected = selectedPlacement?.id === p.id;
            const isCompleted = p.status === "Completed" || p.status === "Finalized";

            return (
              <TableRow
                key={p.id}
                onClick={() => onSelectPlacement(p)}
                className={`hover:bg-zinc-50/80 transition-all duration-200 cursor-pointer ${
                  isSelected ? "bg-blue-50/30" : ""
                }`}
              >
                <TableCell className="font-bold text-zinc-900">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{p.student?.full_name || `Siswa #${p.student_id}`}</span>
                      <span className="block text-xs font-mono font-normal text-zinc-500">
                        NIS: {p.student?.student_number || "-"}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-zinc-700">
                  <p className="font-bold text-zinc-900">{p.company?.name || "Wirausaha Mandiri"}</p>
                  <p className="text-xs text-zinc-500">
                    {p.start_date || "-"} s.d. {p.end_date || "-"}
                  </p>
                </TableCell>
                <TableCell className="text-xs">
                  {isCompleted ? (
                    <Badge variant="neutral" className="inline-flex items-center gap-1">
                      <Archive size={12} /> Diarsip (Alumni)
                    </Badge>
                  ) : (
                    <Badge variant="success" className="inline-flex items-center gap-1">
                      <CheckCircle2 size={12} /> PKL Aktif
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex justify-end">
                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant={isCompleted ? "outline" : "solid"}
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPlacement(p);
                        }}
                        className="flex items-center gap-1.5 cursor-pointer"
                      >
                        {isCompleted ? <FileText size={14} /> : <Archive size={14} />}
                        {isCompleted ? "Lihat Detail" : "Finalisasi Kelulusan"}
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
