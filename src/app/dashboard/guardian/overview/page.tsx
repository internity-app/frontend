"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import { useAuthStore } from "@/stores/useAuthStore";
import { useMonitoringStudentsQuery } from "@/hooks/queries/useMonitoringQueries";
import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { GuardianDashboardData } from "@/types";
import StudentInfoBanner from "../_components/StudentInfoBanner";
import { 
  Building2, 
  AlertCircle,
  Users
} from "lucide-react";

export default function GuardianOverviewPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading } = useAuthStore();
  const canRead = hasPermission("student-analytics:read") && hasRoleType("guardian");

  const { data: studentsResponse, isLoading: isLoadingStudent } = useMonitoringStudentsQuery(
    { per_page: 50 },
    { enabled: !authLoading && canRead }
  );
  
  const { data: dashboardData, isLoading: isLoadingDashboard } = useDashboardQuery(
    !authLoading && canRead
  );

  const students = studentsResponse?.data || [];
  const guardianData = dashboardData as GuardianDashboardData | null;
  const isLoading = isLoadingStudent || isLoadingDashboard;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Dashboard Anak" 
          subtitle="Ringkasan profil, informasi penempatan magang, dan statistik anak Anda."
          icon={Users}
        />
        
        {isLoading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-28 bg-white border border-border rounded-lg"></div>
            <div className="h-64 bg-white border border-border rounded-lg"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="rounded-lg border border-border bg-white p-8 text-center text-text-muted">
            <AlertCircle className="mx-auto h-12 w-12 text-amber-500 mb-3" />
            <h3 className="text-base font-bold text-navy mb-1">Data Anak Tidak Ditemukan</h3>
            <p className="text-sm max-w-md mx-auto">
              Akun wali murid Anda belum terhubung dengan data siswa mana pun di sistem ini. Silakan hubungi admin sekolah Anda untuk melakukan pemetaan.
            </p>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Card 1: Profil Anak Anda */}
            <StudentInfoBanner students={students} isLoading={false} />

            {/* Card 2: Status Penempatan & Rekapitulasi PKL */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-bg pb-3">
                <Building2 size={18} className="text-primary" />
                <h3 className="text-sm font-bold text-navy">Status Penempatan & Rekapitulasi PKL</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="w-auto">
                    <tr className="border-b border-bg text-[10px] text-text-muted font-bold uppercase tracking-wider">
                      <th className="py-2.5 pr-4 text-center w-16">No</th>
                      <th className="py-2.5 px-4">Nama Anak</th>
                      <th className="py-2.5 px-4">Penempatan PKL</th>
                      <th className="py-2.5 px-4">Periode PKL</th>
                      <th className="py-2.5 px-4 text-center">Hadir</th>
                      <th className="py-2.5 px-4 text-center">Terlambat</th>
                      <th className="py-2.5 px-4 text-center">Izin / Sakit</th>
                      <th className="py-2.5 pl-4 text-center">Jurnal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bg text-navy">
                    {students.map((std, index) => {
                      const studentName = std.user?.full_name ?? std.full_name ?? "-";
                      const childDashboard = guardianData?.students?.find(
                        (s) => s.student_name?.toLowerCase() === studentName.toLowerCase()
                      );
                      
                      const pType = childDashboard?.placement?.placement_type;
                      let placementLabel = "-";
                      if (pType === "School") {
                        placementLabel = childDashboard?.placement?.school_name || "Sekolah";
                      } else if (pType === "Entrepreneurship") {
                        placementLabel = "Usaha/Wirausaha";
                      } else if (childDashboard?.placement) {
                        const comp = childDashboard.placement.company_name ?? "";
                        const branch = childDashboard.placement.branch_name ? ` (${childDashboard.placement.branch_name})` : "";
                        placementLabel = comp ? `${comp}${branch}` : "-";
                      }

                      const period = childDashboard?.placement 
                        ? `${childDashboard.placement.start_date} s/d ${childDashboard.placement.end_date}` 
                        : "-";
                      const present = childDashboard?.attendance_summary 
                        ? `${childDashboard.attendance_summary.present} Hari` 
                        : "-";
                      const late = childDashboard?.attendance_summary 
                        ? `${childDashboard.attendance_summary.late} Hari` 
                        : "-";
                      const leave = childDashboard?.attendance_summary 
                        ? `${(childDashboard.attendance_summary.sick ?? 0) + (childDashboard.attendance_summary.permission ?? 0)} Hari` 
                        : "-";
                      const journal = childDashboard?.journal_summary 
                        ? `${childDashboard.journal_summary.approved} / ${childDashboard.journal_summary.total_submitted}` 
                        : "-";

                      return (
                        <tr key={std.id} className="hover:bg-bg/20 transition-colors">
                          <td className="py-3 pr-4 text-center text-text-muted">{index + 1}</td>
                          <td className="py-3 px-4 font-bold text-navy">{studentName}</td>
                          <td className="py-3 px-4 font-semibold">{placementLabel}</td>
                          <td className="py-3 px-4 font-mono text-xs text-text-muted">{period}</td>
                          <td className="py-3 px-4 font-bold text-center text-teal">{present}</td>
                          <td className="py-3 px-4 font-bold text-center text-amber">{late}</td>
                          <td className="py-3 px-4 font-bold text-center text-indigo">{leave}</td>
                          <td className="py-3 pl-4 font-bold text-center text-primary">{journal}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
