"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";

import Button from "@/components/ui/Button";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { Feedback, FeedbackQuestion } from "@/types";
import { useFeedbackDetailQuery, useFeedbackReportsQuery } from "@/hooks/queries/useFeedbackQueries";

import { FileText, HelpCircle, BarChart3, Users, CheckCircle2, Edit3, Loader2 } from "lucide-react";

export default function SchoolFeedbackDetailPage() {
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const id = Number(params.id);

  const canRead = hasPermission("feedbacks:read");
  const canUpdate = hasPermission("feedbacks:create");

  const { data: feedbackData, isLoading: isLoadingDetail } = useFeedbackDetailQuery(id, !authLoading && canRead);
  const { data: reportData, isLoading: isLoadingReport } = useFeedbackReportsQuery({ school_feedback_id: id }, !authLoading && canRead);

  const feedback = feedbackData as Feedback | undefined;
  const isLoading = isLoadingDetail || isLoadingReport;

  const questions: FeedbackQuestion[] = feedback?.questions || [];
  const targetRole = feedback?.target_role || "Responden";

  useEffect(() => {
    setHeaderTitle(feedback ? `Feedback > ${feedback.title}` : "Feedback Evaluasi");
    return () => setHeaderTitle("");
  }, [feedback, setHeaderTitle]);

  if (isLoading || authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-text-muted" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      <SubpageHeader
        title={feedback?.title || "Detail Formulir Feedback"}
        subtitle={`Laporan agregasi dan hasil evaluasi jawaban dari responden (${targetRole}). Status: ${feedback?.is_active ? "Aktif" : "Non-aktif"}`}
        backUrl="/dashboard/feedbacks"
        icon={FileText}
        action={
          canUpdate ? (
            <Button onClick={() => router.push(`/dashboard/feedbacks/${id}/edit`)} className="flex items-center gap-2">
              <Edit3 size={16} />
              Edit Feedback
            </Button>
          ) : undefined
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard 
          title="Target Responden" 
          value={targetRole === "CompanySupervisor" ? "Pembimbing Industri" : targetRole === "Student" ? "Siswa Magang" : targetRole} 
          icon={Users} 
          scopeNote="Penerima Feedback"
        />
        <StatCard 
          title="Jumlah Butir Soal" 
          value={`${questions.length} Pertanyaan`} 
          icon={HelpCircle} 
          scopeNote="Butir Evaluasi"
        />
        <StatCard 
          title="Status Pelaporan" 
          value="Real-Time" 
          icon={BarChart3} 
          scopeNote="Agregasi Otomatis DB"
        />
      </div>

      {/* Questions & Layout Preview */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-6">
        <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-primary" />
          Daftar Pertanyaan & Butir Soal Formulir
        </h2>

        <div className="overflow-x-auto">
          {(() => {
            const questionList = feedback?.questions || [];

            return (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead>Teks Pertanyaan</TableHead>
                    <TableHead className="text-center">Tipe Jawaban</TableHead>
                    <TableHead className="text-center">Wajib Diisi</TableHead>
                    <TableHead>Opsi Pilihan (Jika Pilihan Ganda)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {questionList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-6 text-center text-text-muted italic">
                        Belum ada butir pertanyaan pada formulir ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    questionList.map((q: FeedbackQuestion, idx: number) => {
                      const qText = q.question || "-";
                      const qType = q.type || q.question_type || "Essay";
                      const qIsRequired = q.is_required !== false;
                      const qOptions = q.options || [];
                      
                      const qId = q.id ?? idx;
                      return (
                        <TableRow key={qId}>
                          <TableCell className="text-center font-mono font-medium text-text-muted">{idx + 1}</TableCell>
                          <TableCell className="font-bold text-navy">{qText}</TableCell>
                          <TableCell className="text-center font-mono text-xs font-bold text-text-muted">
                            {qType === "Options" ? "Pilihan Ganda" : (qType === "Scale" ? "Skala 1-5" : "Essay")}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={qIsRequired ? "danger" : "neutral"}>
                              {qIsRequired ? "Wajib" : "Opsional"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-text-muted">
                            {qType === "Options" && qOptions.length > 0
                              ? qOptions.join(", ")
                              : qType === "Scale"
                              ? "Skala Penilaian (1 - 5)"
                              : "Teks Bebas / Esai"}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            );
          })()}
        </div>
      </div>
    </div>
    </PermissionGate>
  );
}
