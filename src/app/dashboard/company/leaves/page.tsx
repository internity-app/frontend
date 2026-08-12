"use client";

import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import { ClipboardList, ShieldAlert } from "lucide-react";
import LeavesTableComponent from "../../_components/leaves/LeavesTableComponent";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";

export default function CompanyLeavesPage() {
  const { hasRoleType, isLoading: authLoading, user } = useAuth();
  
  const linkedCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompanyRole = hasRoleType("company");

  if (isCompanyRole && !linkedCompanyId && !authLoading) {
    return (
      <PermissionGate canAccess={["leaves:read"]} redirectTo="/dashboard">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Akun Anda belum terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi Admin Sekolah untuk menautkan akun Anda ke instansi perusahaan.
            </p>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={["leaves:read"]} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader
          title="Persetujuan Izin Siswa"
          description="Tinjau dan setujui pengajuan izin absen atau dispensasi dari siswa magang di perusahaan Anda."
          icon={ClipboardList}
        />

        <LeavesTableComponent role="company" />
      </div>
    </PermissionGate>
  );
}
