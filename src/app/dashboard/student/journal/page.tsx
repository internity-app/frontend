"use client";

import React, { useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import { PlusCircle, BookOpen } from "lucide-react";
import { JournalTableComponent } from "./_components/JournalTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";

export default function StudentJournalPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("daily-reports:read") && hasRoleType("student");
  const canCreate = hasPermission("daily-reports:create") && hasRoleType("student");

  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Jurnal Harian PKL" 
          subtitle="Catat kegiatan harian Anda. Jurnal yang disetujui akan direkap otomatis."
          icon={BookOpen}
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
          onView={(journal) => router.push(`/dashboard/student/journal/${journal.id}`)}
        />
      </div>
    </PermissionGate>
  );
}

