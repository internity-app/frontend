"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { JournalFormComponent } from "../_components/JournalFormComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { StudentDashboardData } from "@/types/system";

export default function CreateJournalPage() {
  const { isLoading: authLoading, hasPermission, hasRoleType } = useAuthStore();
  const canCreate = hasPermission("daily-reports:create") && hasRoleType("student");
  const { data: dashboardData, isLoading: dashboardLoading } = useDashboardQuery(!authLoading);
  
  const studentData = dashboardData as StudentDashboardData;
  const placementId = studentData?.placement?.id;

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/student/journal">
      <div className="space-y-6">
        {dashboardLoading ? (
          <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
        ) : (
          <JournalFormComponent placementId={placementId} />
        )}
      </div>
    </PermissionGate>
  );
}

