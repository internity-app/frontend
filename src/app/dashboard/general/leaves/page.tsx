"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";
import LeavesTableComponent from "./_components/LeavesTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLeavesQuery } from "@/hooks/queries/student/leavesQueries";
import { FileText, Plus, CheckCircle2, Clock, XCircle, ShieldAlert } from "lucide-react";

export default function GeneralLeavesPage() {
  const router = useRouter();
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();

  const canRead = hasPermission("leaves:read");
  const canCreate = hasPermission("leaves:create");
  const isCompanyRole = hasRoleType("company");
  const linkedCompanyId =
    user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;

  // Overview metrics from initial query
  const { data } = useLeavesQuery({ per_page: 100 });
  const allLeaves = useMemo(() => data?.data || [], [data?.data]);

  const metrics = useMemo(() => {
    const totalCount = data?.meta?.total || allLeaves.length;
    const approvedCount = allLeaves.filter(
      (l) => l.school_approval_status === "Approved" && l.company_approval_status === "Approved"
    ).length;
    const pendingCount = allLeaves.filter(
      (l) => l.school_approval_status === "Pending" || l.company_approval_status === "Pending"
    ).length;
    const rejectedCount = allLeaves.filter(
      (l) => l.school_approval_status === "Rejected" || l.company_approval_status === "Rejected"
    ).length;

    return {
      total: totalCount,
      approved: approvedCount,
      pending: pendingCount,
      rejected: rejectedCount,
    };
  }, [data?.meta?.total, allLeaves]);

  if (isCompanyRole && !linkedCompanyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy-internity">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Akun Anda belum terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi Admin
              Sekolah untuk menautkan akun Anda ke instansi perusahaan.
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
          title="Pengajuan & Persetujuan Izin PKL"
          subtitle="Kelola pengajuan dispensasi, sakit, dan perizinan siswa magang PKL serta pantau proses persetujuan ganda."
          icon={FileText}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                onClick={() => router.push("/dashboard/general/leaves/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Ajukan Izin Baru
              </Button>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Pengajuan Izin"
            value={metrics.total}
            icon={FileText}
          />
          <StatCard
            title="Disetujui Lengkap"
            value={metrics.approved}
            icon={CheckCircle2}
          />
          <StatCard
            title="Menunggu Persetujuan"
            value={metrics.pending}
            icon={Clock}
          />
          <StatCard
            title="Ditolak"
            value={metrics.rejected}
            icon={XCircle}
          />
        </div>

        <LeavesTableComponent />
      </div>
    </PermissionGate>
  );
}
