"use client";

import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, Eye, Edit2 } from "lucide-react";
import { AxiosError } from "axios";
import { SchoolAssessment, ApiErrorResponse } from "@/types";

interface DefenseAssessmentsTableComponentProps {
  assessments: SchoolAssessment[];
  isLoading: boolean;
  error?: AxiosError<ApiErrorResponse> | null;
  canUpdate?: boolean;
  onDetail: (assessment: SchoolAssessment) => void;
  onEdit?: (assessment: SchoolAssessment) => void;
}

export function DefenseAssessmentsTableComponent({
  assessments,
  isLoading,
  error,
  canUpdate,
  onDetail,
  onEdit,
}: DefenseAssessmentsTableComponentProps) {
  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-auto">NAMA SISWA</TableHead>
          <TableHead className="w-auto">RUBRIK Penilaian Sekolah</TableHead>
          <TableHead className="w-auto">SKOR TOTAL</TableHead>
          <TableHead className="w-auto">TANGGAL UJIAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs">
              Memuat data penilaian sekolah...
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
              Belum ada penilaian sekolah yang dibuat.
            </TableCell>
          </TableRow>
        ) : (
          assessments.map((item) => {
            const studentData = item.internship_placement?.student;
            const studentName = studentData?.full_name || "Siswa PKL";
            const studentNis = studentData?.student_number || "-";
            const classNameStr = studentData?.class?.name;
            const majorNameStr = studentData?.class?.major?.name;
            const templateName = item.school_assessment_template?.name || "Template Penilaian Sekolah Sekolah";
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
                      <span>{String(studentName)}</span>
                      <span className="block text-xs font-mono font-normal text-slate-500">
                        NIS: {String(studentNis)}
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
                  {String(templateName)}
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
                  <div className="flex justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(item)}
                      title="Lihat Detail"
                      className="cursor-pointer"
                    >
                      <Eye size={14} className="text-blue-700" />
                    </Button>
                    {canUpdate && onEdit && (
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(item)}
                        title="Ubah Penilaian"
                        className="cursor-pointer"
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    )}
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
