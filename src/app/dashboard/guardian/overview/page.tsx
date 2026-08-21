"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GuardianOverviewPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("student-analytics:read") && hasRoleType("guardian");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Dashboard Anak" 
          subtitle="Ringkasan kegiatan dan status PKL anak Anda."
        />
        
        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <div className="flex h-40 flex-col items-center justify-center text-text-muted">
            <p>Fitur dashboard pantau anak sedang dalam tahap pengembangan (Under Construction).</p>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
