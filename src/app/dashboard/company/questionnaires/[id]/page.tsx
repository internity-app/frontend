"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { questionnaireService } from "@/services";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";

import { 
  HelpCircle, 
  FileText, 
  Building2,
  CheckCircle2
} from "lucide-react";
import { CompanyQuestionnaire } from "@/types";
import PermissionGate from "@/components/auth/PermissionGate";

export default function QuestionnaireDetailPage() {
  const { isLoading: authLoading, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const id = Number(params.id);

  const canRead = hasPermission("company-questionnaires:read");

  useEffect(() => {
    setHeaderTitle("Kuesioner Perusahaan > Detail Kuesioner");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [questionnaire, setQuestionnaire] = useState<CompanyQuestionnaire | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !id || !canRead) return;
    let isMounted = true;

    const fetchDetail = async () => {
      try {
        setIsDetailLoading(true);
        const qRes = await questionnaireService.getQuestionnaireById(id);
        const qData = qRes.data?.data || qRes.data;
        if (isMounted) {
          setQuestionnaire(qData);
        }
      } catch (err) {
        console.error("Gagal mengambil detail kuesioner:", err);
      } finally {
        if (isMounted) setIsDetailLoading(false);
      }
    };

    fetchDetail();
    return () => { isMounted = false; };
  }, [authLoading, id, canRead]);

  if (isDetailLoading) {
    return (
      <div className="p-12 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat detail kuesioner...</p>
      </div>
    );
  }

  if (!questionnaire) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-zinc-200">
        <HelpCircle size={48} className="text-zinc-400 mb-3" />
        <h3 className="text-lg font-bold text-zinc-900">Kuesioner Tidak Ditemukan</h3>
        <p className="text-sm text-zinc-500 max-w-sm mt-1">
          Kuesioner yang Anda cari tidak ditemukan atau Anda tidak memiliki akses.
        </p>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead}>
      <div className="w-full space-y-6">
        <SubpageHeader
          title={questionnaire.title}
          subtitle="Detail master formulir kuesioner dan susunan pertanyaan evaluasi perusahaan."
          backUrl="/dashboard/company/questionnaires"
          icon={HelpCircle}
        />

        {/* Summary Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            title="Perusahaan Mitra"
            value={questionnaire.company?.name || (questionnaire as unknown as Record<string, unknown>).company_name as string || `ID #${questionnaire.company_id}`}
            icon={Building2}
          />
          <StatCard
            title="Status Formulir"
            value={questionnaire.is_active ? "Aktif" : "Non-aktif"}
            icon={CheckCircle2}
          />
          <StatCard
            title="Jumlah Soal"
            value={`${questionnaire.questions?.length || 0} Soal`}
            icon={FileText}
          />
        </div>

        {/* Questions List */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-zinc-950 border-b border-zinc-100 pb-3 flex items-center gap-2">
            <FileText size={18} className="text-zinc-700" />
            Daftar Pertanyaan Kuesioner
          </h2>

          {(() => {
            const qRec = (questionnaire as unknown) as Record<string, unknown>;
            const rawQuestions = questionnaire.questions || qRec.items || qRec.question_list || [];
            const questionList = Array.isArray(rawQuestions) ? rawQuestions : [];

            if (questionList.length === 0) {
              return (
                <div className="py-8 text-center text-xs text-zinc-400 italic">
                  Belum ada butir pertanyaan pada kuesioner ini.
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {questionList.map((qItem: unknown, idx: number) => {
                  const q = (qItem as unknown) as Record<string, unknown>;
                  const qText = (q.question_text as string) || (q.question as string) || (q.text as string) || (q.title as string) || "-";
                  
                  const rawType = (q.type || q.question_type || "Essay").toString();
                  const lowerType = rawType.toLowerCase();
                  let typeLabel = "Essay";
                  let isOptions = false;

                  if (lowerType === "options" || lowerType === "pilihan" || lowerType === "pg" || lowerType === "multiple_choice") {
                    typeLabel = "Pilihan Ganda";
                    isOptions = true;
                  } else if (lowerType === "scale" || lowerType === "skala") {
                    typeLabel = "Skala 1-5";
                  } else {
                    typeLabel = "Essay";
                  }

                  let qOptions: string[] = [];
                  if (isOptions) {
                    if (Array.isArray(q.options)) {
                      qOptions = q.options as string[];
                    } else if (typeof q.options === "string") {
                      try { qOptions = JSON.parse(q.options); } catch { qOptions = []; }
                    }
                  }

                  return (
                    <div key={String(q.id || idx)} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/60 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold font-mono text-zinc-600 bg-zinc-200 px-2 py-0.5 rounded">
                          #{idx + 1}
                        </span>
                        <Badge variant="neutral">
                          {typeLabel}
                        </Badge>
                      </div>
                      <p className="text-sm font-bold text-zinc-900 leading-snug">
                        {qText}
                      </p>
                      {isOptions && qOptions.length > 0 && (
                        <div className="text-xs text-zinc-500 pt-1 flex flex-wrap gap-1">
                          {qOptions.map((opt: string, oIdx: number) => (
                            <span key={oIdx} className="bg-white px-2 py-0.5 rounded border border-zinc-200 font-medium">
                              • {opt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>
    </PermissionGate>
  );
}