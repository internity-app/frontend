import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { Student, Company, User } from "@/types";

export interface AttendanceReportItem {
  id?: number | string;
  student_name?: string;
  class_name?: string;
  major_name?: string;
  school_supervisor_name?: string;
  company_name?: string;
  present_count?: number;
  late_count?: number;
  sick_count?: number;
  permission_count?: number;
  dispensation_count?: number;
  alfa_count?: number;
  attendance_summary?: {
    present?: number;
    late?: number;
    sick?: number;
    permission?: number;
    dispensation?: number;
    alfa?: number;
  };
  student?: Student;
  company?: Company;
  school_supervisor?: User;
}

interface AttendanceReportTableComponentProps {
  reports: AttendanceReportItem[];
  currentPage: number;
  itemsPerPage: number;
}

export function AttendanceReportTableComponent({
  reports,
  currentPage,
  itemsPerPage,
}: AttendanceReportTableComponentProps) {
  return (
    <Table className="w-full border-collapse text-left text-sm md:text-base text-zinc-900">
      <TableHeader className="bg-zinc-50 border-b border-zinc-200">
        <TableRow>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">No</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Siswa</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Pembimbing</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm">Instansi DUDI</TableHead>
          <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Hadir</TableHead>
          <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Telat</TableHead>
          <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Sakit</TableHead>
          <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Izin</TableHead>
          <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Disp</TableHead>
          <TableHead className="px-3 py-4 font-bold text-zinc-700 text-sm text-center">Alfa</TableHead>
          <TableHead className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Rasio</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="divide-y divide-zinc-200">
        {reports.map((item, index) => {
          const summary = item.attendance_summary || {};
          const student = item.student;
          const company = item.company;
          const supervisor = item.school_supervisor;
          const presentVal = summary.present ?? item.present_count ?? 0;
          const lateVal = summary.late ?? item.late_count ?? 0;
          const sickVal = summary.sick ?? item.sick_count ?? 0;
          const permissionVal = summary.permission ?? item.permission_count ?? 0;
          const dispensationVal = summary.dispensation ?? item.dispensation_count ?? 0;
          const alfaVal = summary.alfa ?? item.alfa_count ?? 0;

          const presentTotal = presentVal + lateVal;
          const grandTotal = presentTotal + sickVal + permissionVal + dispensationVal + alfaVal;
          const percentage = grandTotal > 0 ? Math.round((presentTotal / grandTotal) * 100) : 100;
          const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;

          return (
            <TableRow key={item.id ?? index} className="hover:bg-zinc-50/50 transition">
              <TableCell className="px-5 py-4 text-sm font-semibold">{rowNumber}</TableCell>
              <TableCell className="px-5 py-4">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-zinc-950">
                    {item.student_name ?? student?.user?.full_name ?? "-"}
                  </div>
                  <div className="text-sm text-zinc-500 font-semibold">
                    {item.class_name ?? student?.class?.name ?? "-"} • {item.major_name ?? student?.class?.major?.name ?? "-"}
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-600">
                {item.school_supervisor_name ?? supervisor?.full_name ?? "-"}
              </TableCell>
              <TableCell className="px-5 py-4 text-sm font-semibold text-zinc-900">
                {item.company_name ?? company?.name ?? "-"}
              </TableCell>
              <TableCell className="px-3 py-4 text-sm font-bold text-center text-emerald-600">
                {presentVal}
              </TableCell>
              <TableCell className="px-3 py-4 text-sm font-bold text-center text-amber-600">
                {lateVal}
              </TableCell>
              <TableCell className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                {sickVal}
              </TableCell>
              <TableCell className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                {permissionVal}
              </TableCell>
              <TableCell className="px-3 py-4 text-sm font-bold text-center text-zinc-500">
                {dispensationVal}
              </TableCell>
              <TableCell className="px-3 py-4 text-sm font-bold text-center text-red-600">
                {alfaVal}
              </TableCell>
              <TableCell className="px-5 py-4 text-center">
                <Badge variant={percentage >= 90 ? "success" : percentage >= 75 ? "warning" : "danger"}>
                  {percentage}%
                </Badge>
              </TableCell>
            </TableRow>
          );
        })}
        {reports.length === 0 && (
          <TableRow>
            <TableCell colSpan={11} className="text-center py-10 text-sm text-zinc-500 font-semibold">
              Tidak ada data rekapitulasi kehadiran yang terdeteksi.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

