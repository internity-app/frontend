"use client";

import React from "react";
import { MessageSquare } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import GuardianFeedbackTableComponent from "./_components/GuardianFeedbackTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GuardianFeedbackPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("feedbacks:read") && hasRoleType("guardian");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Feedback & Survei Kepuasan" 
          subtitle="Isi survei kepuasan pelaksanaan PKL sekolah untuk Wali Murid."
          icon={MessageSquare}
        />
        
        <GuardianFeedbackTableComponent />
      </div>
    </PermissionGate>
  );
}
