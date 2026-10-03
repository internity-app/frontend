import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { AxiosError } from "axios";
import { AssessmentReport, ApiErrorResponse } from "@/types";
import { Eye, CheckCircle2, Archive } from "lucide-react";
import Link from "next/link";

interface GradeSummaryTableComponentProps {
  placements: AssessmentReport[];
  isLoading?: boolean;
  page?: number;
  perPage?: number;
  error?: AxiosError<ApiErrorResponse> | null;
}

export function GradeSummaryTableComponent({
  placements,
  isLoading = false,
  page = 1,
  perPage = 10,
  error,
}: GradeSummaryTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">NO</TableHead>
          <TableHead className="w-auto">SISWA & NIS</TableHead>
          <TableHead className="w-auto">JURUSAN & KELAS</TableHead>
          <TableHead className="w-auto">PENEMPATAN PKL</TableHead>
          <TableHead className="w-auto">STATUS</TableHead>
          <TableHead className="text-center">NILAI</TableHead>
          <TableHead className="text-center">PREDIKAT</TableHead>
          <TableHead className="text-center">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-10 text-slate-500 text-xs">
              Memuat data penilaian siswa...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : placements.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-10 text-slate-500 text-xs">
              Tidak ada data penilaian yang sesuai filter.
            </TableCell>
          </TableRow>
        ) : (
          placements.map((p, idx) => {
            const isCompleted = p.status === "Completed" || p.status === "Finalized";
            const placementName = p.company?.name || "Internal Sekolah / Wirausaha";

            return (
              <TableRow key={p.id || idx}>
                <TableCell className="font-semibold text-slate-500 text-center text-xs">{idx + 1 + (page - 1) * perPage}</TableCell>
                <TableCell>
                  <p className="font-bold text-navy-internity text-xs">{p.student?.name || "Siswa PKL"}</p>
                  <p className="text-xs text-slate-500 font-mono">NIS: {p.student?.nis || "-"}</p>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="font-medium text-navy-internity">{p.student?.class || "-"}</p>
                  <p className="text-xs text-slate-500">{p.student?.major || "-"}</p>
                </TableCell>
                <TableCell className="text-xs text-navy-internity">{placementName}</TableCell>
                <TableCell className="text-xs">
                  {isCompleted ? (
                    <Badge variant="neutral" className="inline-flex items-center gap-1">
                      <Archive size={12} /> Selesai
                    </Badge>
                  ) : (
                    <Badge variant="success" className="inline-flex items-center gap-1">
                      <CheckCircle2 size={12} /> Aktif
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-center font-bold text-blue-600">
                  {p.final_score ?? "-"}
                </TableCell>
                <TableCell className="text-center text-xs font-medium text-slate-600">
                  {p.predicate ?? "-"}
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex justify-center">
                    <Link href={`/dashboard/school/grade-summary/${p.id}`}>
                      <Button variant="ghost" size="icon-sm" title="Lihat Detail">
                        <Eye size={14} className="text-blue-700" />
                      </Button>
                    </Link>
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
