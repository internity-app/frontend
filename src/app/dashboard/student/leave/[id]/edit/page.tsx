"use client";

import React, { use } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { LeaveFormComponent } from "../../_components/LeaveFormComponent";
import { useLeaveDetailQuery } from "@/hooks/queries/useAttendanceQueries";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";

export default function EditLeavePage({ params }: { params: Promise<{ id: string }> }) {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canUpdate = hasPermission("leaves:update") && hasRoleType("student");

  const resolvedParams = use(params);
  const id = resolvedParams.id;
  
  const { data: response, isLoading } = useLeaveDetailQuery(id);
  const leaveData = response?.data?.data;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/student/leave">
      <div className="space-y-6">
        {leaveData ? (
          <LeaveFormComponent initialData={leaveData} />
        ) : (
          <div className="text-center py-20 text-text-muted">Data izin tidak ditemukan.</div>
        )}
      </div>
    </PermissionGate>
  );
}
