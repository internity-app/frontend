"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { Feedback, FeedbackQuestion } from "@/types";
import { useFeedbackDetailQuery } from '@/hooks/queries/school/feedbacksQueries';
import { useFeedbackReportsQuery } from '@/hooks/queries/school/reportsQueries';
import { useSchoolFeedbackResponsesQuery } from '@/hooks/queries/school/feedbacksQueries';
import { usePagination } from "@/hooks";

import { FileText, HelpCircle, Users, CheckCircle2, Edit3, Loader2, Eye } from "lucide-react";

export default function SchoolFeedbackDetailPage() {
  const { isLoading: authLoading, hasPermission } = useAuthStore();
  const router = useRouter();

  const params = useParams();
  const id = Number(params.id);

  const canRead = hasPermission("feedbacks:read");
  const canUpdate = hasPermission("feedbacks:create");

  const [activeTab, setActiveTab] = useState<"questions" | "responses">("questions");
  const { currentPage, perPage, setPaginationMeta, goToPage, setPerPage } = usePagination({ initialPerPage: 10 });

  const { data: feedbackData, isLoading: isLoadingDetail } = useFeedbackDetailQuery(id, !authLoading && canRead);
  const { isLoading: isLoadingReport } = useFeedbackReportsQuery({ school_feedback_id: id }, !authLoading && canRead);
  
  const { data: responsesData, isLoading: isLoadingResponses } = useSchoolFeedbackResponsesQuery(
    { school_feedback_id: id, page: currentPage, per_page: perPage },
    !authLoading && canRead && activeTab === "responses"
  );

  useEffect(() => {
    if (responsesData?.meta) {
      setPaginationMeta(responsesData.meta);
    }
  }, [responsesData, setPaginationMeta]);

  const feedback = feedbackData as Feedback | undefined;
  const isLoading = isLoadingDetail || isLoadingReport;

  const questions: FeedbackQuestion[] = feedback?.questions || [];
  const targetRole = feedback?.target_role || "";

  const getTargetRoleLabel = (role: string) => {
    switch (role) {
      case "Student": return "Siswa PKL";
      case "Parent": return "Orang Tua / Wali";
      case "SchoolSupervisor": return "Pembimbing Sekolah";
      case "CompanySupervisor": return "Pembimbing Industri";
      default: return role || "Responden";
    }
  };

  const targetRoleLabel = getTargetRoleLabel(targetRole);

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
        subtitle={`Detail Feedback ${feedback?.title || ""} untuk ${targetRoleLabel}`}
        backUrl="/dashboard/general/feedbacks"
        icon={FileText}
        action={
          canUpdate ? (
            <Button onClick={() => router.push(`/dashboard/general/feedbacks/${id}/edit`)} className="flex items-center gap-2">
              <Edit3 size={16} />
              Edit Feedback
            </Button>
          ) : undefined
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard 
          title="Target Responden" 
          value={targetRoleLabel} 
          icon={Users} 
          scopeNote="Penerima Feedback"
        />
        <StatCard 
          title="Jumlah Butir Soal" 
          value={`${questions.length} Pertanyaan`} 
          icon={HelpCircle} 
          scopeNote="Butir Evaluasi"
        />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab("questions")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
            activeTab === "questions"
              ? "border-primary text-primary"
              : "border-transparent text-text-muted hover:text-navy"
          }`}
        >
          Pertanyaan ({questions.length})
        </button>
        <button
          onClick={() => setActiveTab("responses")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
            activeTab === "responses"
              ? "border-primary text-primary"
              : "border-transparent text-text-muted hover:text-navy"
          }`}
        >
          Daftar Tanggapan ({responsesData?.meta?.total ?? 0})
        </button>
      </div>

      {activeTab === "questions" ? (
        /* Questions & Layout Preview */
        <div className="bg-white border border-border rounded-lg p-6 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-primary" />
            Daftar Pertanyaan & Butir Soal Formulir
          </h2>

          <div className="overflow-x-auto">
            {(() => {
              const questionList = feedback?.questions || [];

              return (
                <Table>
                  <TableHeader className="w-auto">
                    <TableRow>
                      <TableHead className="w-12 text-center">No</TableHead>
                      <TableHead className="w-auto">Teks Pertanyaan</TableHead>
                      <TableHead className="text-center">Tipe Jawaban</TableHead>
                      <TableHead className="text-center">Wajib Diisi</TableHead>
                      <TableHead className="w-auto">Opsi Pilihan (Jika Pilihan Ganda)</TableHead>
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
                        const qType = q.question_type || "Essay";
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
      ) : (
        /* Responses List */
        <div className="bg-white border border-border rounded-lg p-6 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3 flex items-center gap-2">
            <Users size={16} className="text-primary" />
            Daftar Responden Yang Sudah Mengisi
          </h2>

          <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
            <Table>
              <TableHeader className="w-auto">
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead className="w-auto">Nama Responder</TableHead>
                  <TableHead className="w-auto">Siswa Terkait</TableHead>
                  <TableHead className="w-auto">Kelas & Jurusan</TableHead>
                  <TableHead className="w-auto">Tanggal Mengisi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingResponses ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center justify-center text-text-muted text-xs">
                        <Loader2 className="h-6 w-6 animate-spin mb-2" />
                        <span>Memuat data tanggapan...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : !responsesData?.data || responsesData.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-text-muted text-xs italic">
                      Belum ada responden yang mengisi feedback ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  (responsesData.data || []).map((item, idx) => {
                    const responderName = item.responder?.full_name || "Tidak Diketahui";
                    const studentName = item.placement?.student?.full_name || "-";
                    
                    const studentClass = item.placement?.student?.class;
                    const classLabel = studentClass 
                      ? `${studentClass.name} (${studentClass.major?.code || "-"})` 
                      : "-";

                    const dateLabel = item.submitted_at
                      ? new Date(item.submitted_at).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "-";

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="text-center font-mono text-xs text-text-muted font-medium">
                          {(currentPage - 1) * perPage + idx + 1}
                        </TableCell>
                        <TableCell className="font-bold text-navy">{responderName}</TableCell>
                        <TableCell className="font-medium">{studentName}</TableCell>
                        <TableCell className="text-sm text-text-muted">{classLabel}</TableCell>
                        <TableCell className="font-mono text-sm text-text-muted">{dateLabel}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              router.push(`/dashboard/general/feedbacks/responses/${item.id}`)
                            }
                          >
                            <Eye size={14} className="mr-1.5" />
                            Lihat Jawaban
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>

            <TablePagination
              current_page={currentPage}
              last_page={responsesData?.meta?.last_page || 1}
              total={responsesData?.meta?.total || 0}
              per_page={perPage}
              dataCount={responsesData?.data?.length || 0}
              onPageChange={goToPage}
              onPerPageChange={setPerPage}
              isLoading={isLoadingResponses}
            />
          </div>
        </div>
      )}
    </div>
    </PermissionGate>
  );
}
