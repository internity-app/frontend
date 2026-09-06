"use client";

import React, { useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { PlusCircle, FileText } from "lucide-react";
import LeaveTableComponent from "./_components/LeaveTableComponent";
import { LeaveDetailModal } from "./_components/LeaveDetailModal";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAlertModal } from "@/hooks/useAlertModal";
import { useDeleteLeaveMutation } from "@/hooks/mutations/useLeaveMutations";
import { Leave } from "@/types";

export default function StudentLeavePage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("leaves:read") && hasRoleType("student");
  const canCreate = hasPermission("leaves:create") && hasRoleType("student");

  const [selectedLeaveId, setSelectedLeaveId] = useState<number | null>(null);
  const router = useRouter();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const deleteLeaveMutation = useDeleteLeaveMutation();

  const handleDeleteLeave = (leave: Leave) => {
    showAlert({
      title: "Batalkan Pengajuan Izin",
      message: `Apakah Anda yakin ingin membatalkan pengajuan ${leave.leave_type === "Sick" ? "sakit" : "izin"} ini? Pengajuan yang dibatalkan tidak dapat dikembalikan.`,
      variant: "danger",
      showCancel: true,
      confirmText: "Ya, Batalkan",
      cancelText: "Kembali",
      onConfirm: async () => {
        try {
          await deleteLeaveMutation.mutateAsync(leave.id);
        } catch {
          // Handled centrally
        } finally {
          closeAlert();
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteLeaveMutation.isPending}
        />

        <PageHeader 
          title="Pengajuan Izin & Sakit" 
          subtitle="Ajukan dan pantau status perizinan atau sakit Anda selama masa PKL."
          icon={FileText}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button variant="solid" onClick={() => router.push("/dashboard/student/leave/create")}>
                <PlusCircle size={18} className="mr-2" />
                Ajukan Izin Baru
              </Button>
            </PermissionGate>
          }
        />

        <LeaveTableComponent
          onView={(leave) => setSelectedLeaveId(leave.id)}
          onEdit={(leave) => router.push(`/dashboard/student/leave/${leave.id}/edit`)}
          onDelete={handleDeleteLeave}
        />

        <LeaveDetailModal 
          isOpen={!!selectedLeaveId}
          onClose={() => setSelectedLeaveId(null)}
          leaveId={selectedLeaveId}
        />
      </div>
    </PermissionGate>
  );
}


