import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { Student, Company, InternshipPlacement } from "@/types";

export interface JournalReportItem {
  id?: number | string;
  report_date?: string;
  work_description?: string;
  activity_summary?: string;
  report_status?: string;
  student_name?: string;
  class_name?: string;
  company_name?: string;
  student?: Student;
  company?: Company;
  internship_placement?: InternshipPlacement;
  placement?: InternshipPlacement;
}

interface JournalReportTableComponentProps {
  reports: JournalReportItem[];
  currentPage: number;
  itemsPerPage: number;
}

export function JournalReportTableComponent({
  reports,
  currentPage,
  itemsPerPage,
}: JournalReportTableComponentProps) {
  const statusConfig: Record<string, { label: string; variant: "warning" | "success" | "neutral" | "danger" }> = {
    Submitted: { label: "Pending", variant: "warning" },
    Approved: { label: "Disetujui", variant: "success" },
    Revision: { label: "Revisi", variant: "neutral" },
    Rejected: { label: "Ditolak", variant: "danger" }
  };

  return (
    <Table className="w-full border-collapse text-left text-sm md:text-base text-zinc-900">
      <TableHeader className="bg-zinc-50 border-b border-zinc-200">
        <TableRow>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">No</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Siswa</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Perusahaan</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Tanggal Jurnal</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Deskripsi Aktivitas Pekerjaan</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="divide-y divide-zinc-200">
        {reports.map((item, index) => {
          const placement = item.internship_placement || item.placement;
          const student = placement?.student || item.student;
          const userObj = student?.user;
          const studentName = item.student_name ?? userObj?.full_name ?? student?.full_name ?? "-";
          const className = item.class_name ?? student?.class?.name ?? "-";
          const companyObj = placement?.company || item.company;
          const companyName = item.company_name ?? companyObj?.name ?? "-";
          const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;

          const formattedDate = item.report_date
            ? new Date(item.report_date).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric"
              })
            : "-";

          const statusMeta = statusConfig[item.report_status || ""] || { label: item.report_status || "-", variant: "neutral" };

          return (
            <TableRow key={item.id ? String(item.id) : index} className="hover:bg-zinc-50/50 transition">
              <TableCell className="px-5 py-4 text-sm font-semibold">{rowNumber}</TableCell>
              <TableCell className="px-5 py-4">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-zinc-950">
                    {studentName}
                  </div>
                  <div className="text-sm text-zinc-500 font-semibold">
                    {className}
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-900">
                {companyName}
              </TableCell>
              <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-600">
                {formattedDate}
              </TableCell>
              <TableCell className="px-5 py-4 text-sm text-zinc-700 leading-relaxed max-w-sm whitespace-pre-wrap font-medium">
                {item.work_description || item.activity_summary || "-"}
              </TableCell>
              <TableCell className="px-5 py-4 text-center">
                <Badge variant={statusMeta.variant}>
                  <span className="flex items-center gap-1">
                    {item.report_status === "Approved" && <CheckCircle2 size={12} />}
                    {item.report_status === "Submitted" && <Clock size={12} />}
                    {item.report_status === "Rejected" && <AlertCircle size={12} />}
                    {statusMeta.label}
                  </span>
                </Badge>
              </TableCell>
            </TableRow>
          );
        })}
        {reports.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-10 text-sm text-zinc-500 font-semibold">
              Tidak ada data rekapitulasi jurnal harian yang terdeteksi.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

