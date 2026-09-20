"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import StudentQuestionnaireTableComponent from "./_components/StudentQuestionnaireTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { HelpCircle } from "lucide-react";

export default function StudentQuestionnairePage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("company-questionnaires:read") && hasRoleType("student");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Kuesioner & Evaluasi" 
          subtitle="Isi kuesioner yang diberikan oleh industri tempat Anda melaksanakan PKL."
          icon={HelpCircle}
        />
        
        <StudentQuestionnaireTableComponent />
      </div>
    </PermissionGate>
  );
}
