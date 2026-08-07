import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";

export interface GradeSummaryItem {
  id: number;
  studentName: string;
  studentNumber: string;
  className: string;
  majorName: string;
  majorId: string;
  classId: string;
  companyName: string;
  schoolScore: number | null;
  companyScore: number | null;
  finalScore: number | null;
  predicate: string;
  status?: string;
}

interface GradeSummaryTableComponentProps {
  grades: GradeSummaryItem[];
  isLoading?: boolean;
}

export function GradeSummaryTableComponent({
  grades,
  isLoading = false,
}: GradeSummaryTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center">NO</TableHead>
          <TableHead>SISWA</TableHead>
          <TableHead>JURUSAN & KELAS</TableHead>
          <TableHead>PERUSAHAAN MITRA</TableHead>
          <TableHead className="text-center">NILAI INDUSTRI</TableHead>
          <TableHead className="text-center">NILAI SEKOLAH</TableHead>
          <TableHead className="text-center">NILAI AKHIR</TableHead>
          <TableHead className="text-center">PREDIKAT</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-10 text-zinc-400 text-xs">
              Memuat data rekapitulasi nilai akhir...
            </TableCell>
          </TableRow>
        ) : grades.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-10 text-zinc-400 text-xs">
              Tidak ada data rekap nilai yang sesuai filter.
            </TableCell>
          </TableRow>
        ) : (
          grades.map((item, idx) => (
            <TableRow key={item.id || idx}>
              <TableCell className="font-semibold text-zinc-400 text-center text-xs">{idx + 1}</TableCell>
              <TableCell>
                <p className="font-bold text-zinc-950 text-xs">{item.studentName}</p>
                <p className="text-xs text-zinc-500 font-mono">NIS: {item.studentNumber}</p>
              </TableCell>
              <TableCell className="text-xs">
                <p className="font-medium text-zinc-900">{item.className}</p>
                <p className="text-xs text-zinc-500">{item.majorName}</p>
              </TableCell>
              <TableCell className="text-xs text-zinc-700">{item.companyName}</TableCell>
              <TableCell className="text-center font-bold text-blue-600 text-xs">
                {item.companyScore !== null ? Number(item.companyScore).toFixed(2) : "-"}
              </TableCell>
              <TableCell className="text-center font-bold text-emerald-600 text-xs">
                {item.schoolScore !== null ? Number(item.schoolScore).toFixed(2) : "-"}
              </TableCell>
              <TableCell className="text-center font-bold text-zinc-900 text-xs">
                {item.finalScore !== null ? Number(item.finalScore).toFixed(2) : "-"}
              </TableCell>
              <TableCell className="text-center text-xs">
                <Badge
                  variant={
                    item.predicate.includes("A") || item.predicate.includes("Baik")
                      ? "success"
                      : item.predicate.includes("Cukup")
                      ? "warning"
                      : "neutral"
                  }
                >
                  {item.predicate}
                </Badge>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
