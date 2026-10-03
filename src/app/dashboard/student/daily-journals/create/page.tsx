"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { JournalFormComponent } from "../_components/JournalFormComponent";

export default function CreateJournalPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canCreate = hasPermission("daily-reports:create") && hasRoleType("student");

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/student/daily-journals">
      <div className="w-full">
        <JournalFormComponent />
      </div>
    </PermissionGate>
  );
}
