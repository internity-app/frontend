"use client";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, FileText } from "lucide-react";
import { CompanyAssessment } from "@/types";

interface CompanyAssessmentsTableComponentProps {
  assessments: CompanyAssessment[];
  isLoading: boolean;
  onDetail: (assessment: CompanyAssessment) => void;
}

export function CompanyAssessmentsTableComponent({
  assessments,
  isLoading,
  onDetail,
}: CompanyAssessmentsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>NAMA SISWA</TableHead>
          <TableHead>RUBRIK PENILAIAN</TableHead>
          <TableHead>SKOR TOTAL</TableHead>
          <TableHead>TANGGAL PENILAIAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Memuat data penilaian industri...
            </TableCell>
          </TableRow>
        ) : assessments.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
              Belum ada penilaian industri yang dibuat.
            </TableCell>
          </TableRow>
        ) : (
          assessments.map((item) => {
            const studentData = item.internship_placement?.student;
            const studentName = studentData?.full_name || "Siswa PKL";
            const studentNis = studentData?.student_number || "-";
            const templateName = item.company_assessment_template?.name || "-";
            const formattedDate = item.created_at
              ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
              : "-";

            return (
              <TableRow key={item.id}>
                <TableCell className="font-bold text-navy">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal/10 text-teal shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{String(studentName)}</span>
                      <span className="block text-xs font-mono font-normal text-text-muted">
                        NIS: {String(studentNis)}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-text-muted font-medium">
                  {String(templateName)}
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant="success">
                    Skor: {Number(item.total_score || 0).toFixed(1)} / 100
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-text-muted">
                  {formattedDate}
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex justify-end">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(item)}
                      title="Lihat Detail"
                    >
                      <FileText size={14} className="text-blue" />
                    </Button>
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
