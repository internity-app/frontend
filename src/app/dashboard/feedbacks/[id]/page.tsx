"use client";

import React, { useState, useEffect } from "react";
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
import { feedbackService } from "@/services";

import { 
  ArrowLeft, 
  FileText, 
  HelpCircle, 
  RefreshCw, 
  BarChart3, 
  Users, 
  CheckCircle2,
  Edit3
} from "lucide-react";

export default function SchoolFeedbackDetailPage() {
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const id = Number(params.id);

  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("school-feedbacks:read");
  const canUpdate = isSuperAdmin || hasPermission("school-feedbacks:update");

  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [reportData, setReportData] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setHeaderTitle(feedback ? `Feedback > ${feedback.title}` : "Feedback Evaluasi");
    return () => setHeaderTitle("");
  }, [feedback, setHeaderTitle]);

  useEffect(() => {
    if (authLoading || !canRead || !id) return;

    let isMounted = true;
    const fetchFeedbackDetails = async () => {
      try {
        setIsLoading(true);
        const [detailRes, reportRes] = await Promise.allSettled([
          feedbackService.getSchoolFeedbackById(id),
          feedbackService.getFeedbackReports({ school_feedback_id: id })
        ]);

        if (!isMounted) return;

        if (detailRes.status === "fulfilled") {
          setFeedback(detailRes.value.data?.data || detailRes.value.data);
        }

        if (reportRes.status === "fulfilled") {
          setReportData(reportRes.value.data?.data || reportRes.value.data);
        }
      } catch (err) {
        console.error("Gagal memuat detail feedback:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchFeedbackDetails();

    return () => {
      isMounted = false;
    };
  }, [id, canRead, authLoading]);

  const questions: FeedbackQuestion[] = feedback?.questions || [];
  const targetRole = feedback?.target_role || "Responden";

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
              {questions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-6 text-center text-zinc-400 italic">
                    Belum ada butir pertanyaan pada formulir ini.
                  </TableCell>
                </TableRow>
              ) : (
                questions.map((q: FeedbackQuestion, idx: number) => (
                  <TableRow key={q.id || idx}>
                    <TableCell className="text-center font-mono font-medium text-zinc-400">{idx + 1}</TableCell>
                    <TableCell className="font-bold text-zinc-900">{q.question_text}</TableCell>
                    <TableCell className="text-center font-mono text-xs font-bold text-zinc-600">
                      {q.type}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={q.is_required ? "danger" : "neutral"}>
                        {q.is_required ? "Wajib" : "Opsional"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-600">
                      {q.type === "Options" && Array.isArray(q.options)
                        ? q.options.join(", ")
                        : q.type === "Scale"
                        ? "Skala Penilaian (1 - 5)"
                        : "Teks Bebas / Esai"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
    </PermissionGate>
  );
}
