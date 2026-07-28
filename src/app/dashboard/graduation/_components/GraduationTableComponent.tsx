"use client";

import React from "react";
import { InternshipPlacement, Certificate } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { ChevronRight } from "lucide-react";

interface GraduationTableComponentProps {
  placements: InternshipPlacement[];
  selectedPlacement: InternshipPlacement | null;
  isLoading: boolean;
  onSelectPlacement: (placement: InternshipPlacement) => void;
}

export function GraduationTableComponent({
  placements,
  selectedPlacement,
  isLoading,
  onSelectPlacement,
}: GraduationTableComponentProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-zinc-500">
        <span className="text-sm">Memuat data penempatan...</span>
      </div>
    );
  }

  if (placements.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-500 text-sm md:text-base">
        Tidak ada data penempatan aktif yang ditemukan.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Siswa & NIS</TableHead>
            <TableHead>Periode & Tempat</TableHead>
            <TableHead>Status PKL</TableHead>
            <TableHead className="text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {placements.map((p) => {
            const isSelected = selectedPlacement?.id === p.id;

            return (
              <TableRow
                key={p.id}
                onClick={() => onSelectPlacement(p)}
                className={`hover:bg-zinc-50/80 transition-all duration-200 cursor-pointer ${
                  isSelected ? "bg-zinc-50 font-medium" : ""
                }`}
              >
                <TableCell>
                  <p className="font-bold text-zinc-950">{p.student?.full_name || `Siswa #${p.student_id}`}</p>
                  <p className="text-xs md:text-sm text-zinc-500">{p.student?.student_number || "-"}</p>
                </TableCell>
                <TableCell>
                  <p className="text-zinc-900 font-semibold">{p.company?.name || "Wirausaha Mandiri"}</p>
                  <p className="text-xs md:text-sm text-zinc-500">{p.start_date || "-"} s.d. {p.end_date || "-"}</p>
                </TableCell>
                <TableCell>
                  <Badge variant={p.status === "Completed" ? "neutral" : "success"}>
                    {p.status === "Completed" ? "Arsip" : "Aktif"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <ChevronRight className="h-5 w-5 text-zinc-400 group-hover:text-zinc-600 inline" />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
