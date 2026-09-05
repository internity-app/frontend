"use client";

import React, { useState } from "react";
import { BookOpen } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import { GuardianJournalTableComponent } from "../_components/GuardianJournalTableComponent";
import { GuardianJournalDetailModal } from "../_components/GuardianJournalDetailModal";
import { useModalState } from "@/hooks";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GuardianJournalPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("daily-reports:read") && hasRoleType("guardian");

  const [searchTerm, setSearchTerm] = useState("");
  const modalState = useModalState<number>();

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Pantau Jurnal" 
          subtitle="Baca jurnal kegiatan harian yang ditulis oleh anak Anda selama PKL."
          icon={BookOpen}
        />

        <div className="rounded-lg border border-border bg-white p-4 shadow-sm flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:max-w-xs">
            <SearchInput 
              placeholder="Cari kegiatan jurnal..." 
              value={searchTerm} 
              onChange={setSearchTerm} 
            />
          </div>
        </div>
        
        <GuardianJournalTableComponent 
          searchTerm={searchTerm}
          onView={(journal) => modalState.openView(journal.id)}
        />

        <GuardianJournalDetailModal
          isOpen={modalState.isOpen && modalState.mode === "view"}
          onClose={modalState.closeModal}
          journalId={modalState.selectedData}
        />
      </div>
    </PermissionGate>
  );
}
