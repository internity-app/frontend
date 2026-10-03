"use client";

import React, { use } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { LeaveFormComponent } from "../../_components/LeaveFormComponent";
import { useLeaveDetailQuery } from "@/hooks/queries/student/leavesQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { Loader2, FileText } from "lucide-react";

export default function EditLeavePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const { hasPermission, hasRoleType } = useAuthStore();
  const canUpdate = hasPermission("leaves:update") || hasRoleType("student");

  const { data: leaveData, isLoading } = useLeaveDetailQuery(id);

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-internity" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/student/leaves">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Sunting Pengajuan Izin"
          subtitle="Perbarui informasi pengajuan izin yang masih berstatus menunggu verifikasi."
          backUrl="/dashboard/student/leaves"
          icon={FileText}
        />

        <div className="w-full bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          {leaveData ? (
            <LeaveFormComponent initialData={leaveData} />
          ) : (
            <div className="text-center py-20 text-slate-500 text-sm">
              Data pengajuan izin tidak ditemukan.
            </div>
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
