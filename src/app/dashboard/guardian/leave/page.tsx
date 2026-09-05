"use client";

import React, { useState } from "react";
import { FileText } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import GuardianLeaveTableComponent from "../_components/GuardianLeaveTableComponent";
import { GuardianLeaveDetailModal } from "../_components/GuardianLeaveDetailModal";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GuardianLeavePage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("leaves:read") && hasRoleType("guardian");

  const [selectedLeaveId, setSelectedLeaveId] = useState<number | null>(null);

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Pantau Pengajuan Izin & Sakit" 
          subtitle="Lihat riwayat izin atau sakit anak Anda dan pantau status persetujuannya."
          icon={FileText}
        />
        
        <GuardianLeaveTableComponent onView={(leave) => setSelectedLeaveId(leave.id)} />

        <GuardianLeaveDetailModal 
          leaveId={selectedLeaveId} 
          isOpen={!!selectedLeaveId} 
          onClose={() => setSelectedLeaveId(null)} 
        />
      </div>
    </PermissionGate>
  );
}
