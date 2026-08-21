"use client";

import React, { use, useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import { useStudentQuestionnaireDetailQuery } from "@/hooks/queries/useStudentQuestionnaireQueries";
import { questionnaireService } from "@/services/questionnaireService";
import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { StudentDashboardData } from "@/types/system";
import { Loader2, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";

export default function FillQuestionnairePage({ params }: { params: Promise<{ id: string }> }) {
  const { isLoading: authLoading, hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("questionnaires:read") && hasRoleType("student");
  
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const { data: dashboardData } = useDashboardQuery(!authLoading);
  const placementId = (dashboardData as StudentDashboardData)?.placement?.id;

  const { data: questionnaire, isLoading } = useStudentQuestionnaireDetailQuery(id);
  
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleAnswerChange = (questionId: number, val: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementId) {
      toast.error("Data penempatan magang tidak ditemukan.");
      return;
    }
    
    let missingRequired = false;
    questionnaire?.questions?.forEach(q => {
      if (q.id === undefined) return; if (q.is_required && !answers[q.id]) {
        missingRequired = true;
      }
    });

    if (missingRequired) {
      toast.error("Harap isi semua pertanyaan yang wajib.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([qId, text]) => ({
        question_id: Number(qId),
        answer_text: text
      }));

      await questionnaireService.submitStudentQuestionnaire({
        company_questionnaire_id: Number(id),
        internship_placement_id: placementId,
        answers: formattedAnswers
      });
      
      setIsSuccess(true);
      toast.success("Kuesioner berhasil dikirim.");
    } catch {
      toast.error("Gagal mengirim kuesioner.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl shadow-sm border border-border">
          <CheckCircle2 className="w-16 h-16 text-success mb-4" />
          <h2 className="text-2xl font-bold text-navy mb-2">Terima Kasih!</h2>
          <p className="text-text-muted mb-6">Jawaban kuesioner Anda telah berhasil direkam.</p>
          <Button onClick={() => router.push("/dashboard/student/questionnaire")}>Kembali ke Daftar Kuesioner</Button>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard/student/questionnaire")} className="p-2 hover:bg-bg rounded-full transition-colors text-text-muted hover:text-navy">
            <ArrowLeft size={20} />
          </button>
          <PageHeader 
            title={questionnaire?.title || "Isi Kuesioner"} 
            subtitle="Jawab pertanyaan-pertanyaan berikut dengan jujur dan seksama."
          />
        </div>
        
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : questionnaire ? (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-border p-6 space-y-8">
            <div className="space-y-6">
              {questionnaire.questions?.map((q, idx) => (
                <div key={q.id || idx} className="space-y-3 p-4 bg-bg/30 rounded-lg border border-border/50">
                  <label className="block text-sm font-semibold text-navy">
                    {idx + 1}. {q.question} {q.is_required && <span className="text-danger">*</span>}
                  </label>
                  
                  {q.question_type === "Scale" ? (
                    <div className="flex items-center gap-4 flex-wrap">
                      {[1, 2, 3, 4, 5].map(score => (
                        <label key={score} className="flex items-center gap-2 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-[:checked]:bg-primary/5 has-[:checked]:border-primary min-w-[60px] justify-center">
                          <input 
                            type="radio" 
                            name={"q_" + (q.id || idx)} 
                            value={score}
                            required={q.is_required}
                            className="text-primary focus:ring-primary hidden" 
                            onChange={(e) => handleAnswerChange(q.id as number, e.target.value)}
                          />
                          <span className="font-bold text-lg">{score}</span>
                        </label>
                      ))}
                      <span className="text-xs text-text-muted ml-2">(1: Sangat Buruk - 5: Sangat Baik)</span>
                    </div>
                  ) : q.question_type === "Options" && q.options ? (
                    <div className="space-y-2">
                      {q.options.map(opt => (
                        <label key={opt} className="flex items-center gap-3 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-[:checked]:bg-primary/5 has-[:checked]:border-primary">
                          <input 
                            type="radio" 
                            name={"q_" + (q.id || idx)} 
                            value={opt} 
                            required={q.is_required}
                            className="text-primary focus:ring-primary" 
                            onChange={(e) => handleAnswerChange(q.id as number, e.target.value)}
                          />
                          <span className="text-sm font-medium">{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <Textarea 
                      placeholder="Ketik jawaban Anda di sini..."
                      rows={3}
                      required={q.is_required}
                      onChange={(e) => handleAnswerChange(q.id as number, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-border mt-8">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/student/questionnaire")} disabled={isSubmitting}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting || !questionnaire.questions?.length} className="min-w-[120px]">
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    Mengirim...
                  </span>
                ) : "Kirim Jawaban"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="text-center py-20 text-text-muted">Data kuesioner tidak ditemukan.</div>
        )}
      </div>
    </PermissionGate>
  );
}




