"use client";

import React, { useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import { PlusCircle } from "lucide-react";
import LeaveTableComponent from "./_components/LeaveTableComponent";
import { LeaveDetailModal } from "./_components/LeaveDetailModal";
import { Leave } from "@/types/attendance";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

export default function StudentLeavePage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("leaves:read") && hasRoleType("student");
  const canCreate = hasPermission("leaves:create") && hasRoleType("student");

  const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
  const router = useRouter();

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Pengajuan Izin & Sakit" 
          subtitle="Ajukan dan pantau status perizinan atau sakit Anda selama masa PKL."
          action={
            <PermissionGate canAccess={canCreate}>
              <Button variant="solid" onClick={() => router.push("/dashboard/student/leave/create")}>
                <PlusCircle size={18} className="mr-2" />
                Ajukan Izin Baru
              </Button>
            </PermissionGate>
          }
        />

        <LeaveTableComponent onView={(leave) => setSelectedLeave(leave)} onEdit={(leave) => router.push(`/dashboard/student/leave/${leave.id}/edit`)} />

        <LeaveDetailModal 
          isOpen={!!selectedLeave}
          onClose={() => setSelectedLeave(null)}
          leave={selectedLeave}
        />
      </div>
    </PermissionGate>
  );
}

