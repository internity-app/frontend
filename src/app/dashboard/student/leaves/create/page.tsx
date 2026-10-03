"use client";

import React from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { LeaveFormComponent } from "../_components/LeaveFormComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { FileText } from "lucide-react";

export default function CreateLeavePage() {
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("leaves:create");

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/student/leaves">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Pengajuan Izin Baru"
          subtitle="Isi formulir ketidakhadiran, sakit, atau dispensasi kegiatan PKL secara lengkap."
          backUrl="/dashboard/student/leaves"
          icon={FileText}
        />

        <div className="w-full bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <LeaveFormComponent />
        </div>
      </div>
    </PermissionGate>
  );
}
