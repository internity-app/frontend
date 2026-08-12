"use client";

import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import { ClipboardList } from "lucide-react";
import LeavesTableComponent from "../../_components/leaves/LeavesTableComponent";
import PermissionGate from "@/components/auth/PermissionGate";

export default function SchoolLeavesPage() {
  return (
    <PermissionGate canAccess={["leaves:read"]} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader
          title="Persetujuan Izin Siswa"
          description="Tinjau dan setujui pengajuan izin absen atau dispensasi dari siswa binaan Anda."
          icon={ClipboardList}
        />

        <LeavesTableComponent role="school" />
      </div>
    </PermissionGate>
  );
}
