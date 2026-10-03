"use client";

import React, { useMemo } from "react";
import { AxiosError } from "axios";
import { InternshipPlacement, ApiErrorResponse } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import { User, Archive, CheckCircle2, Eye } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface GraduationTableComponentProps {
  placements: InternshipPlacement[];
  isLoading: boolean;
  onSelectPlacement: (placement: InternshipPlacement) => void;
  onTriggerFinalize: (placement: InternshipPlacement) => void;
  canUpdate?: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onToggleSelectAll: () => void;
}

export function GraduationTableComponent({
  placements,
  isLoading,
  onSelectPlacement,
  onTriggerFinalize,
  canUpdate = false,
  error,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
}: GraduationTableComponentProps) {

  const activePlacements = useMemo(() => placements.filter(p => p.status !== "Completed" && p.status !== "Finalized"), [placements]);
  const isAllSelected = activePlacements.length > 0 && activePlacements.every(p => selectedIds.includes(p.id));

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          {canUpdate && (
            <TableHead className="w-12 text-center">
              <Checkbox
                id="select-all"
                checked={isAllSelected}
                onChange={onToggleSelectAll}
                disabled={activePlacements.length === 0}
              />
            </TableHead>
          )}
          <TableHead className="w-auto">SISWA & NIS</TableHead>
          <TableHead className="w-auto">PENEMPATAN PKL & PERIODE</TableHead>
          <TableHead className="w-auto">STATUS PENEMPATAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={canUpdate ? 5 : 4} className="text-center py-8 text-slate-500 text-xs">
              Memuat data penempatan siswa...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={canUpdate ? 5 : 4} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : placements.length === 0 ? (
          <TableRow>
            <TableCell colSpan={canUpdate ? 5 : 4} className="text-center py-8 text-slate-500 text-xs">
              Belum ada data penempatan siswa yang sesuai.
            </TableCell>
          </TableRow>
        ) : (
          placements.map((p) => {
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
                className="hover:bg-slate-50/80 transition-all duration-200 cursor-pointer"
              >
                {canUpdate && (
                  <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                    {!isCompleted && (
                      <Checkbox
                        id={`select-${p.id}`}
                        checked={selectedIds.includes(p.id)}
                        onChange={() => onToggleSelect(p.id)}
                      />
                    )}
                  </TableCell>
                )}
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-blue-700/10 text-blue-700 shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{p.student?.full_name || `Siswa #${p.student_id}`}</span>
                      <span className="block text-xs font-mono font-normal text-slate-500">
                        NIS: {p.student?.student_number || "-"}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-navy-internity">
                  <p className="font-bold text-navy-internity">{placementName}</p>
                  <p className="text-xs text-slate-500">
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
                        variant={isCompleted ? "ghost" : "teal-internity"}
                        size={isCompleted ? "icon-sm" : "sm"}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCompleted) {
                            onSelectPlacement(p);
                          } else {
                            onTriggerFinalize(p);
                          }
                        }}
                        className="flex items-center gap-1.5 cursor-pointer rounded-md"
                        title={isCompleted ? "Lihat Detail" : "Finalisasi Kelulusan"}
                      >
                        {isCompleted ? <Eye size={14} className="text-blue-700" /> : <Archive size={14} />}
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
