import React from "react";
import { Student, StudentDashboardData } from "@/types";
import { GraduationCap } from "lucide-react";

interface StudentInfoBannerProps {
  students?: (Student | StudentDashboardData)[];
  isLoading?: boolean;
}

export default function StudentInfoBanner({ students = [], isLoading }: StudentInfoBannerProps) {
  if (isLoading) {
    return (
      <div className="bg-white border border-border rounded-sm p-5 shadow-xs animate-pulse">
        <div className="h-5 w-40 bg-bg rounded mb-4"></div>
        <div className="space-y-3">
          <div className="h-4 bg-bg rounded w-full"></div>
          <div className="h-4 bg-bg rounded w-5/6"></div>
          <div className="h-4 bg-bg rounded w-4/6"></div>
        </div>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-sm p-5 text-sm">
        <p className="font-bold">Siswa Tidak Terhubung</p>
        <p className="text-xs text-amber-700/90 mt-1">
          Akun wali murid Anda belum terhubung dengan data siswa magang aktif di sistem. Silakan hubungi admin sekolah.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-border rounded-sm p-5 shadow-xs transition-all hover:shadow-md/5">
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-bg">
        <GraduationCap className="h-5 w-5 text-primary" />
        <h3 className="text-sm font-bold text-navy">Informasi Anak Anda</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="w-auto">
            <tr className="border-b border-bg text-[10px] text-text-muted font-bold uppercase tracking-wider">
              <th className="py-2.5 pr-4">Nama Lengkap</th>
              <th className="py-2.5 px-4">NIS</th>
              <th className="py-2.5 px-4">Kelas</th>
              <th className="py-2.5 pl-4">Jurusan / Keahlian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bg text-navy">
            {students.map((item, index) => {
              const studentName = "student_name" in item ? item.student_name : (item.user?.full_name ?? item.full_name ?? "-");
              const studentNis = (item as unknown as Record<string, string>).student_number ?? (item as unknown as Record<string, string>).nis ?? "-";
              const className = (item as unknown as Record<string, string>).class_name ?? (item as unknown as Record<string, Record<string, string>>).class?.name ?? "-";
              const majorName = (item as unknown as Record<string, string>).major_name ?? (item as unknown as Record<string, Record<string, Record<string, string>>>).class?.major?.name ?? "-";
              const key = ("id" in item ? item.id : null) || index;
              return (
                <tr key={key} className="hover:bg-bg/20 transition-colors">
                  <td className="py-3 pr-4 font-bold text-navy">{studentName}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-xs">{studentNis}</td>
                  <td className="py-3 px-4 font-semibold">{className}</td>
                  <td className="py-3 pl-4 font-semibold text-text-muted">{majorName}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
