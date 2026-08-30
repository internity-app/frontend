"use client";

import React from "react";
import { AxiosError } from "axios";
import { InternshipPlacement, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Archive, CheckCircle2, Eye } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface GraduationTableComponentProps {
  placements: InternshipPlacement[];
  isLoading: boolean;
  selectedPlacement: InternshipPlacement | null;
  onSelectPlacement: (placement: InternshipPlacement) => void;
  onTriggerFinalize: (placement: InternshipPlacement) => void;
  canUpdate?: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
}

export function GraduationTableComponent({
  placements,
  isLoading,
  selectedPlacement,
  onSelectPlacement,
  onTriggerFinalize,
  canUpdate = false,
  error,
}: GraduationTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">SISWA & NIS</TableHead>
          <TableHead className="w-auto">PENEMPATAN PKL & PERIODE</TableHead>
          <TableHead className="w-auto">STATUS PENEMPATAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-text-muted text-xs">
              Memuat data penempatan siswa...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-danger text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : placements.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-8 text-text-muted text-xs">
              Belum ada data penempatan siswa yang sesuai.
            </TableCell>
          </TableRow>
        ) : (
          placements.map((p) => {
            const isSelected = selectedPlacement?.id === p.id;
            const isCompleted = p.status === "Completed" || p.status === "Finalized";

            const placementTypeVal = p.placement_type;
            const placementName = p.company 
              ? p.company.name 
              : (placementTypeVal === "School" 
                  ? (p.school_name || "Sekolah") 
                  : (placementTypeVal === "Entrepreneurship" 
                      ? "Usaha/Wirausaha" 
                      : "-"));

            return (
              <TableRow
                key={p.id}
                onClick={() => onSelectPlacement(p)}
                className={`hover:bg-bg/80 transition-all duration-200 cursor-pointer ${
                  isSelected ? "bg-blue/10" : ""
                }`}
              >
                <TableCell className="font-bold text-navy">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-blue/10 text-blue shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{p.student?.full_name || `Siswa #${p.student_id}`}</span>
                      <span className="block text-xs font-mono font-normal text-text-muted">
                        NIS: {p.student?.student_number || "-"}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-navy">
                  <p className="font-bold text-navy">{placementName}</p>
                  <p className="text-xs text-text-muted">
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
                        variant={isCompleted ? "ghost" : "solid"}
                        size={isCompleted ? "icon-sm" : "sm"}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCompleted) {
                            onSelectPlacement(p);
                          } else {
                            onTriggerFinalize(p);
                          }
                        }}
                        className="flex items-center gap-1.5 cursor-pointer"
                        title={isCompleted ? "Lihat Detail" : "Finalisasi Kelulusan"}
                      >
                        {isCompleted ? <Eye size={14} className="text-blue" /> : <Archive size={14} />}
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
