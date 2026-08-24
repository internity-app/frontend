"use client";

import PermissionGate from "@/components/auth/PermissionGate";
import { LeaveFormComponent } from "../_components/LeaveFormComponent";
import { useAuthStore } from "@/stores/useAuthStore";

export default function CreateLeavePage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canCreate = hasPermission("leaves:create") && hasRoleType("student");

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/student/leave">
      <div className="space-y-6">
        <LeaveFormComponent />
      </div>
    </PermissionGate>
  );
}
