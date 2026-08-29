"use client";

import React, { use } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { JournalFormComponent } from "../../_components/JournalFormComponent";
import { useDailyReportDetailQuery } from "@/hooks/queries/useJournalQueries";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";

export default function EditJournalPage({ params }: { params: Promise<{ id: string }> }) {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canUpdate = hasPermission("daily-reports:update") && hasRoleType("student");

  const resolvedParams = use(params);
  const id = resolvedParams.id;
  
  const { data: response, isLoading } = useDailyReportDetailQuery(id);
  const journalData = response || undefined;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/student/journal">
      <div className="space-y-6">
        {journalData ? (
          <JournalFormComponent initialData={journalData} placementId={journalData.internship_placement_id} />
        ) : (
          <div className="text-center py-20 text-text-muted">Data jurnal tidak ditemukan.</div>
        )}
      </div>
    </PermissionGate>
  );
}

