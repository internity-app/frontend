import React from "react";
import { InternshipPlacement } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Info } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface PlacementsTableComponentProps {
  placements: InternshipPlacement[];
  isLoading?: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  currentPage: number;
  perPage: number;
  onEdit: (placement: InternshipPlacement) => void;
  onDelete: (id: number | string) => void;
  onDetail: (placement: InternshipPlacement) => void;
}

export function PlacementsTableComponent({
  placements,
  isLoading = false,
  canUpdate,
  canDelete,
  currentPage,
  perPage,
  onEdit,
  onDelete,
  onDetail,
}: PlacementsTableComponentProps) {
  const getPlacementTypeLabel = (type?: string | null) => {
    if (type === "Industry") return "Industri";
    if (type === "Entrepreneurship") return "Wirausaha";
    return type || "-";
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    });
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead>Nama Siswa / NIS</TableHead>
          <TableHead>Tipe</TableHead>
          <TableHead>Perusahaan Mitra / DUDI</TableHead>
          <TableHead>Pembimbing Sekolah</TableHead>
          <TableHead>Template Nilai</TableHead>
          <TableHead>Rentang Tanggal</TableHead>
          <TableHead className="text-center w-28">Status</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {placements.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={9} className="py-20 text-center text-zinc-400 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-zinc-300" />
                <span>Belum ada plotting penempatan siswa yang diinisialisasi.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          placements.map((p: InternshipPlacement, index: number) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;

            return (
              <TableRow key={p.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                  {rowNumber}
                </TableCell>

                <TableCell className="font-bold text-zinc-950">
                  <div>{p.student?.full_name || "Siswa"}</div>
                  <div className="text-sm font-medium text-zinc-500 font-mono mt-0.5">{p.student?.student_number}</div>
                </TableCell>

                <TableCell className="font-semibold text-sm">
                  <Badge variant={p.placement_type === "Industry" ? "success" : "neutral"}>
                    {getPlacementTypeLabel(p.placement_type)}
                  </Badge>
                </TableCell>

                <TableCell className="font-bold text-zinc-800">
                  {p.company ? (
                    <div>
                      <div>{p.company.name}</div>
                      {p.company_branch && (
                        <div className="text-sm font-medium text-zinc-500 mt-0.5">Cabang: {p.company_branch.name}</div>
                      )}
                    </div>
                  ) : (
                    <span className="text-zinc-400 italic font-medium">Bukan Industri / Wirausaha</span>
                  )}
                </TableCell>

                <TableCell className="font-semibold text-zinc-800">
                  {((p.school_supervisor as Record<string, unknown> | null)?.full_name as string) ?? ((p.school_supervisor as Record<string, unknown> | null)?.employee_number as string) ?? "-"}
                </TableCell>

                <TableCell className="font-semibold text-zinc-800 text-sm">
                  {p.school_assessment_template?.name || p.assessment_template?.name || "-"}
                </TableCell>

                <TableCell className="text-sm font-mono text-zinc-600">
                  {formatDate(p.start_date)} - {formatDate(p.end_date)}
                </TableCell>

                <TableCell className="text-center">
                  <Badge variant={p.status === "Active" ? "success" : p.status === "Completed" ? "neutral" : p.status === "Cancelled" ? "danger" : "warning"}>
                    {p.status}
                  </Badge>
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex justify-end items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(p)}
                      title="Lihat Detail"
                    >
                      <Eye size={15} className="text-zinc-500" />
                    </Button>

                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onEdit(p)}
                        title="Edit Penempatan"
                      >
                        <Edit2 size={15} className="text-zinc-600" />
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDelete(p.id)}
                        title="Hapus Penempatan"
                      >
                        <Trash2 size={15} className="text-red-500" />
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
