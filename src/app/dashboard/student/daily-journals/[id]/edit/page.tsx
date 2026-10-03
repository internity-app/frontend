"use client";

import React, { use } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { JournalFormComponent } from "../../_components/JournalFormComponent";
import { useDailyReportDetailQuery } from '@/hooks/queries/student/dailyReportsQueries';
import { useAuthStore } from "@/stores/useAuthStore";
import { Loader2, AlertCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import { useRouter } from "next/navigation";

export default function EditJournalPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const { hasPermission, hasRoleType } = useAuthStore();
  const canUpdate = hasPermission("daily-reports:update") || hasRoleType("student");

  const { data: journalData, isLoading, isError } = useDailyReportDetailQuery(id);

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-internity" />
      </div>
    );
  }

  if (isError || !journalData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertCircle size={36} className="text-red-600" />
        <p className="text-red-600 font-semibold">Data jurnal tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Button variant="outline" onClick={() => router.push("/dashboard/student/daily-journals")}>
          Kembali ke Daftar Jurnal
        </Button>
      </div>
    );
  }

  if (journalData.report_status === "Approved") {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertCircle size={36} className="text-amber-500" />
        <p className="text-navy-internity font-semibold">Jurnal ini telah disetujui dan tidak dapat diubah lagi.</p>
        <Button variant="outline" onClick={() => router.push("/dashboard/student/daily-journals")}>
          Kembali ke Daftar Jurnal
        </Button>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/student/daily-journals">
      <div className="w-full">
        <JournalFormComponent initialData={journalData} />
      </div>
    </PermissionGate>
  );
}
