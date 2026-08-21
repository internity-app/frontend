"use client";

import React, { useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import { PlusCircle } from "lucide-react";
import { JournalTableComponent } from "./_components/JournalTableComponent";
import { JournalDetailModal } from "./_components/JournalDetailModal";
import { DailyReport } from "@/types";
import { useModalState } from "@/hooks";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

export default function StudentJournalPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("daily-reports:read") && hasRoleType("student");
  const canCreate = hasPermission("daily-reports:create") && hasRoleType("student");

  const [searchTerm, setSearchTerm] = useState("");
  const modalState = useModalState<DailyReport>();
  const router = useRouter();

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Jurnal Harian PKL" 
          subtitle="Catat kegiatan harian Anda. Jurnal yang disetujui akan direkap otomatis."
          action={
            <PermissionGate canAccess={canCreate}>
              <Button onClick={() => router.push("/dashboard/student/journal/create")}>
                <PlusCircle size={18} className="mr-2" />
                Isi Jurnal
              </Button>
            </PermissionGate>
          }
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
        
        <JournalTableComponent 
          searchTerm={searchTerm} 
          onEdit={(journal) => router.push(`/dashboard/student/journal/${journal.id}/edit`)}
          onView={(journal) => modalState.openView(journal)}
        />

        <JournalDetailModal
          isOpen={modalState.isOpen && modalState.mode === "view"}
          onClose={modalState.closeModal}
          journal={modalState.selectedData}
        />
      </div>
    </PermissionGate>
  );
}

