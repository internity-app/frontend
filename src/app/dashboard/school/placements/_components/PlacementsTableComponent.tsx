
import { InternshipPlacement, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Info } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

interface PlacementsTableComponentProps {
  placements: InternshipPlacement[];
  isLoading?: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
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
  error = null,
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
    if (type === "School") return "Sekolah";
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
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead className="w-auto">Nama Siswa</TableHead>
          <TableHead className="w-auto">Tipe</TableHead>
          <TableHead className="w-auto">Penempatan PKL</TableHead>
          <TableHead className="w-auto">Pembimbing Sekolah</TableHead>
          <TableHead className="w-auto">Template Nilai</TableHead>
          <TableHead className="w-auto">Rentang Tanggal</TableHead>
          <TableHead className="text-center w-28">Status</TableHead>
          <TableHead className="text-right w-24">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={9} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : placements.length === 0 && !isLoading ? (
          <TableRow>
            <TableCell colSpan={9} className="py-20 text-center text-slate-500 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-slate-500" />
                <span>Belum ada plotting penempatan siswa yang diinisialisasi.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          placements.map((p: InternshipPlacement, index: number) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;

            return (
              <TableRow key={p.id}>
                <TableCell className="text-center w-12 font-mono font-medium text-slate-500">
                  {rowNumber}
                </TableCell>

                <TableCell className="font-bold text-navy-internity">
                  <div>{p.student?.full_name || "Siswa"}</div>
                  <div className="text-sm font-medium text-slate-500 font-mono mt-0.5">{p.student?.student_number}</div>
                </TableCell>

                <TableCell className="font-semibold text-sm">
                  <Badge variant={p.placement_type === "Industry" ? "success" : "neutral"}>
                    {getPlacementTypeLabel(p.placement_type)}
                  </Badge>
                </TableCell>

                <TableCell className="font-bold text-navy-internity">
                  {p.company ? (
                    <div>
                      <div>{p.company.name}</div>
                      {p.company_branch && (
                        <div className="text-sm font-medium text-slate-500 mt-0.5">Cabang: {p.company_branch.name}</div>
                      )}
                    </div>
                  ) : p.placement_type === "School" ? (
                    <span>{p.school_name || "Sekolah"}</span>
                  ) : p.placement_type === "Entrepreneurship" ? (
                    <span>Usaha/Wirausaha</span>
                  ) : (
                    <span className="text-slate-500 italic font-medium">-</span>
                  )}
                </TableCell>

                <TableCell className="font-semibold text-navy-internity">
                  {p.school_supervisor?.full_name ?? "-"}
                </TableCell>

                <TableCell className="font-semibold text-navy-internity text-sm">
                  {p.school_assessment_template?.name || "-"}
                </TableCell>

                <TableCell className="text-sm font-mono text-slate-500">
                  {formatDate(p.start_date)} - {formatDate(p.end_date)}
                </TableCell>

                <TableCell className="text-center">
                  <Badge variant={p.status === "Active" ? "success" : p.status === "Completed" ? "neutral" : p.status === "Cancelled" ? "danger" : "warning"}>
                    {p.status === "Active" ? "Aktif PKL" : p.status === "Completed" ? "Selesai PKL" : p.status === "Pending" ? "Menunggu Persetujuan Perusahaan" : p.status === "Cancelled" ? "Dibatalkan" : p.status === "Dropped" ? "Putus PKL" : p.status === "Draft" ? "Draf" : p.status}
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
                      <Eye size={14} className="text-blue-700" />
                    </Button>

                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(p)}
                        title="Edit Penempatan"
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDelete(p.id)}
                        title="Hapus Penempatan"
                      >
                        <Trash2 size={13} />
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

