"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import JournalsTableComponent from "./_components/JournalsTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDailyReportsQuery } from '@/hooks/queries/school/reportsQueries';
import { BookOpen, Plus, CheckCircle2, Clock, AlertTriangle, ShieldAlert } from "lucide-react";

export default function GeneralJournalsPage() {
  const router = useRouter();
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();

  const canRead = hasPermission("daily-reports:read") || hasPermission("validate-daily-reports:read");
  const canCreate = hasPermission("daily-reports:create") && hasRoleType("student");
  const isCompanyRole = hasRoleType("company");
  const linkedCompanyId =
    user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;

  // Overview metrics query
  const { data } = useDailyReportsQuery({ per_page: 100 });
  const allJournals = useMemo(() => data?.data || [], [data?.data]);

  const metrics = useMemo(() => {
    const totalCount = data?.meta?.total || allJournals.length;
    const approvedCount = allJournals.filter((j) => j.report_status === "Approved").length;
    const pendingCount = allJournals.filter(
      (j) => j.report_status === "Submitted" || j.report_status === "Pending"
    ).length;
    const revisionOrRejectedCount = allJournals.filter(
      (j) => j.report_status === "Revision" || j.report_status === "Rejected"
    ).length;

    return {
      total: totalCount,
      approved: approvedCount,
      pending: pendingCount,
      revisionOrRejected: revisionOrRejectedCount,
    };
  }, [data?.meta?.total, allJournals]);

  if (isCompanyRole && !linkedCompanyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy-internity">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Akun Anda belum terhubung ke instansi perusahaan mitra PKL mana pun. Silakan hubungi Admin
              Sekolah untuk menautkan akun Anda ke industri yang sesuai.
            </p>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Jurnal Harian PKL"
          subtitle="Kelola, pantau, dan validasi catatan jurnal harian kegiatan praktik kerja lapangan siswa."
          icon={BookOpen}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                onClick={() => router.push("/dashboard/general/journals/create")}
                className="flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus size={16} />
                Tulis Jurnal Baru
              </Button>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Laporan Jurnal"
            value={metrics.total}
            icon={BookOpen}
          />
          <StatCard
            title="Disetujui Pembimbing"
            value={metrics.approved}
            icon={CheckCircle2}
          />
          <StatCard
            title="Menunggu Validasi"
            value={metrics.pending}
            icon={Clock}
          />
          <StatCard
            title="Perlu Revisi / Ditolak"
            value={metrics.revisionOrRejected}
            icon={AlertTriangle}
          />
        </div>

        <JournalsTableComponent />
      </div>
    </PermissionGate>
  );
}
