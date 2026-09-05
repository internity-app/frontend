"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import StudentGradesTableComponent from "./_components/StudentGradesTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { Award } from "lucide-react";

export default function StudentGradesPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("certificates:read") && hasRoleType("student");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Nilai & Sertifikat Akhir" 
          subtitle="Lihat nilai akhir dan unduh sertifikat PKL yang telah diterbitkan."
          icon={Award}
        />
        
        <StudentGradesTableComponent />
      </div>
    </PermissionGate>
  );
}
