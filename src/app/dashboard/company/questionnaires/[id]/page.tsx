"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

import Button from "@/components/ui/Button";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";

import { 
  HelpCircle, 
  ArrowLeft, 
  FileText, 
  Users, 
  Eye, 
  Loader2,
  Calendar,
  UserCheck,
  Building2,
  CheckCircle2
} from "lucide-react";
import { CompanyQuestionnaireResponse } from "@/types";

export default function QuestionnaireDetailPage() {
  const { user, isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);

  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canRead = isSuperAdmin || hasPermission("questionnaires:read");

  // Manual Fetching States
  const [questionnaire, setQuestionnaire] = useState<any>(null);
  const [responses, setResponses] = useState<CompanyQuestionnaireResponse[]>([]);

  const [isDetailLoading, setIsDetailLoading] = useState(true);

  // Selected response for viewing answer details modal
  const [selectedResponse, setSelectedResponse] = useState<CompanyQuestionnaireResponse | null>(null);

  useEffect(() => {
    if (authLoading || !id || !canRead) return;
    let isMounted = true;

    const fetchDetailAndResponses = async () => {
      try {
        setIsDetailLoading(true);
        const qRes = await api.get(`/v1/company/questionnaires/${id}`);

        if (!isMounted) return;
        setQuestionnaire(qRes.data?.data || qRes.data);

        // TODO: Backend belum memiliki endpoint GET /v1/company/questionnaires/{id}/responses
        // Perlu dibuat endpoint tersebut di backend agar respon siswa bisa ditampilkan.
        try {
          const respRes = await api.get(`/v1/company/questionnaires/${id}/responses`);
          if (isMounted) setResponses(respRes.data?.data || respRes.data || []);
        } catch {
          console.warn(`Endpoint /v1/company/questionnaires/${id}/responses belum tersedia di backend.`);
          if (isMounted) setResponses([]);
        }
      } catch (err) {
        console.error("Gagal mengambil detail kuesioner:", err);
      } finally {
        if (isMounted) setIsDetailLoading(false);
      }
    };

    fetchDetailAndResponses();
    return () => { isMounted = false; };
  }, [authLoading, id, canRead]);

  if (authLoading || isDetailLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center p-8 text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>Memuat detail kuesioner...</span>
      </div>
    );
  }

  if (!canRead || !questionnaire) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-zinc-200">
        <HelpCircle size={48} className="text-zinc-400 mb-3" />
        <h3 className="text-lg font-bold text-zinc-900">Kuesioner Tidak Ditemukan</h3>
        <p className="text-sm text-zinc-500 max-w-sm mt-1">
          Kuesioner yang Anda cari tidak ditemukan atau Anda tidak memiliki akses.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <SubpageHeader
        title={questionnaire.title}
        subtitle="Detail formulir kuesioner dan tinjauan riwayat jawaban yang telah dikirim oleh siswa magang."
        backUrl="/dashboard/company/questionnaires"
        icon={HelpCircle}
      />

      {/* Summary Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-zinc-200 bg-white shadow-xs space-y-1">
          <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
            <Building2 size={14} /> Perusahaan Mitra
          </span>
          <p className="text-base font-bold text-zinc-950 truncate">
            {questionnaire.company?.name || `ID #${questionnaire.company_id}`}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200 bg-white shadow-xs space-y-1">
          <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
            <CheckCircle2 size={14} /> Status Formulir
          </span>
          <div>
            <Badge variant={questionnaire.is_active ? "success" : "neutral"}>
              {questionnaire.is_active ? "Aktif (Menerima Pengisian)" : "Non-aktif (Draf)"}
            </Badge>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200 bg-white shadow-xs space-y-1">
          <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
            <FileText size={14} /> Jumlah Soal Pertanyaan
          </span>
          <p className="text-lg font-extrabold font-mono text-zinc-950">
            {questionnaire.questions?.length || 0} Soal
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200 bg-white shadow-xs space-y-1">
          <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
            <Users size={14} /> Total Siswa Mengisi
          </span>
          <p className="text-lg font-extrabold font-mono text-emerald-700">
            {responses.length} Respon
          </p>
        </div>
      </div>

      {/* Questions Preview Accordion / List */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-zinc-950 border-b border-zinc-100 pb-3 flex items-center gap-2">
          <FileText size={18} className="text-zinc-700" />
          Daftar Pertanyaan Kuesioner
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {questionnaire.questions?.map((q: any, idx: number) => (
            <div key={idx} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/60 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold font-mono text-zinc-600 bg-zinc-200 px-2 py-0.5 rounded">
                  #{idx + 1}
                </span>
                <Badge variant="neutral">
                  {q.type === "Options" ? "Pilihan Ganda" : q.type === "Scale" ? "Skala 1-5" : "Essay"}
                </Badge>
              </div>
              <p className="text-sm font-bold text-zinc-900 leading-snug">
                {q.question_text || (q as any).question}
              </p>
              {q.options && q.options.length > 0 && (
                <div className="text-xs text-zinc-500 pt-1 flex flex-wrap gap-1">
                  {q.options.map((opt: any, oIdx: number) => (
                    <span key={oIdx} className="bg-white px-2 py-0.5 rounded border border-zinc-200 font-medium">
                      • {opt}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Student Responses Table Section */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs overflow-hidden space-y-4">
        <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-950 flex items-center gap-2">
            <UserCheck size={18} className="text-zinc-700" />
            Riwayat Pengisian Siswa Magang ({responses.length})
          </h2>
        </div>

        {isDetailLoading ? (
          <div className="py-12 text-center text-sm text-zinc-500">
            Memuat riwayat pengisian siswa...
          </div>
        ) : responses.length === 0 ? (
          <div className="py-12 text-center text-sm text-zinc-500">
            Belum ada siswa magang yang mengisi kuesioner ini.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Siswa Magang</TableHead>
                <TableHead>NIS / Nomor Siswa</TableHead>
                <TableHead>Waktu Pengisian</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {responses.map((resp) => (
                <TableRow key={resp.id}>
                  <TableCell className="font-bold text-zinc-900">
                    {resp.student?.full_name || `Siswa ID #${resp.student_id}`}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-zinc-600">
                    {resp.student?.student_number || "-"}
                  </TableCell>
                  <TableCell className="text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} className="text-zinc-400" />
                      {resp.submitted_at ? new Date(resp.submitted_at).toLocaleString("id-ID") : "-"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="solid"
                      size="sm"
                      onClick={() => setSelectedResponse(resp)}
                      className="h-8 px-3 text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Eye size={12} />
                      Lihat Jawaban
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Answer Detail Modal */}
      <Modal
        isOpen={!!selectedResponse}
        onClose={() => setSelectedResponse(null)}
        title={`Detail Jawaban: ${selectedResponse?.student?.full_name || "Siswa"}`}
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 text-xs space-y-1">
            <p className="font-bold text-zinc-900">{selectedResponse?.student?.full_name}</p>
            <p className="text-zinc-500">
              Waktu Submit: {selectedResponse?.submitted_at ? new Date(selectedResponse.submitted_at).toLocaleString("id-ID") : "-"}
            </p>
          </div>

          <div className="space-y-4 pt-1">
            {selectedResponse?.answers && selectedResponse.answers.length > 0 ? (
              selectedResponse.answers.map((ans, aIdx) => (
                <div key={ans.id || aIdx} className="p-4 rounded-xl border border-zinc-200 bg-white space-y-2">
                  <span className="text-xs font-bold text-zinc-500 block">
                    Soal #{aIdx + 1}
                  </span>
                  <p className="text-xs md:text-sm font-bold text-zinc-900">
                    {ans.question_text || (ans as any).question?.question_text || `Pertanyaan #${ans.question_id}`}
                  </p>
                  <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs md:text-sm text-zinc-800 font-medium">
                    {ans.answer_text || "(Kosong)"}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-xs text-zinc-400">
                Tidak ada rincian jawaban.
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
