"use client";

import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye } from "lucide-react";
import { CompanyAssessment, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

interface CompanyAssessmentsTableComponentProps {
  assessments: CompanyAssessment[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  onDetail: (assessment: CompanyAssessment) => void;
}

export function CompanyAssessmentsTableComponent({
  assessments,
  isLoading,
  error,
  onDetail,
}: CompanyAssessmentsTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">NAMA SISWA</TableHead>
          <TableHead className="w-auto">RUBRIK PENILAIAN</TableHead>
          <TableHead className="w-auto">SKOR TOTAL</TableHead>
          <TableHead className="w-auto">TANGGAL PENILAIAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Memuat data penilaian industri...
            </TableCell>
          </TableRow>
        ) : error ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : assessments.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Belum ada penilaian industri yang dibuat.
            </TableCell>
          </TableRow>
        ) : (
          assessments.map((item) => {
            const studentData = item.internship_placement?.student;
            const studentName = studentData?.full_name ?? "Siswa PKL";
            const studentNis = studentData?.student_number ?? "-";
            const classNameStr = studentData?.class?.name;
            const majorNameStr = studentData?.class?.major?.name;
            const templateName = item.company_assessment_template?.name ?? "-";
            const formattedDate = item.created_at
              ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
              : "-";

            return (
              <TableRow key={item.id}>
                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-teal-internity/10 text-teal-internity shrink-0">
                      <User size={16} />
                    </div>
                    <div>
                      <span>{studentName}</span>
                      <span className="block text-xs font-mono font-normal text-slate-500">
                        NIS: {studentNis}
                      </span>
                      {classNameStr && classNameStr !== "-" && (
                        <span className="block text-xs font-normal text-slate-500">
                          Kelas: {classNameStr}
                        </span>
                      )}
                      {majorNameStr && majorNameStr !== "-" && (
                        <span className="block text-xs font-normal text-slate-500">
                          Jurusan: {majorNameStr}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-slate-500 font-medium">
                  {templateName}
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant="success">
                    Skor: {Number(item.total_score || 0).toFixed(1)} / 100
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-slate-500">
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
                      <Eye size={14} className="text-blue-700" />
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
