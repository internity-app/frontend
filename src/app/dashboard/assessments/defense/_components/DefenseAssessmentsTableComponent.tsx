"use client";

import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { User, FileText, Edit3 } from "lucide-react";
import { SchoolAssessment, InternshipPlacement } from "@/types";

interface DefenseAssessmentsTableComponentProps {
  assessments: SchoolAssessment[];
  isLoading: boolean;
  canUpdate?: boolean;
  onDetail: (assessment: SchoolAssessment) => void;
  onEdit?: (assessment: SchoolAssessment) => void;
}

export function DefenseAssessmentsTableComponent({
  assessments,
  isLoading,
  canUpdate,
  onDetail,
  onEdit,
}: DefenseAssessmentsTableComponentProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>NAMA SISWA</TableHead>
          <TableHead>RUBRIK SIDANG</TableHead>
          <TableHead>SKOR TOTAL</TableHead>
          <TableHead>TANGGAL UJIAN</TableHead>
          <TableHead className="text-right">AKSI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-text-muted text-xs">
              Memuat data penilaian sidang...
            </TableCell>
          </TableRow>
        ) : assessments.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-8 text-text-muted text-xs">
              Belum ada penilaian sidang yang dibuat.
            </TableCell>
          </TableRow>
        ) : (
          assessments.map((item) => {
            const studentData = item.internship_placement?.student;
            const studentName = studentData?.full_name || studentData?.user?.full_name || "Siswa PKL";
            const studentNis = studentData?.student_number || "-";
            const templateName = item.school_assessment_template?.name || "Template Sidang Sekolah";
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
                  <div className="flex justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(item)}
                      title="Lihat Detail"
                      className="cursor-pointer"
                    >
                      <FileText size={14} className="text-blue" />
                    </Button>
                    {canUpdate && onEdit && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onEdit(item)}
                        title="Ubah Penilaian"
                        className="cursor-pointer"
                      >
                        <Edit3 size={14} className="text-amber" />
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
