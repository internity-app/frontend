"use client";

import React, { useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import LeaveTableComponent from "../../student/leave/_components/LeaveTableComponent";
import { LeaveDetailModal } from "../../student/leave/_components/LeaveDetailModal";
import { Leave } from "@/types/attendance";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GuardianLeavePage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("leaves:read") && hasRoleType("guardian");

  const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Pantau Pengajuan Izin & Sakit" 
          subtitle="Lihat riwayat izin atau sakit anak Anda dan pantau status persetujuannya."
        />
        
        <LeaveTableComponent onView={setSelectedLeave} />

        <LeaveDetailModal 
          leave={selectedLeave} 
          isOpen={!!selectedLeave} 
          onClose={() => setSelectedLeave(null)} 
        />
      </div>
    </PermissionGate>
  );
}
