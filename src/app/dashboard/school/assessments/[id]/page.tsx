"use client";

import React, { use } from "react";
import Link from "next/link";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDefenseAssessmentDetailQuery } from "@/hooks/queries/school/assessmentsQueries";
import { usePlacementDetailQuery } from '@/hooks/queries/school/placementsQueries';
import { formatDate } from "@/lib/utils";
import {
  Award,
  Edit3,
  User,
  Calendar,
  Layers,
  CheckCircle2,
  Loader2,
  GraduationCap,
  MessageSquare,
} from "lucide-react";

export default function SchoolDefenseAssessmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("sidang-assessments:read");
  const canUpdate = hasPermission("sidang-assessments:update");

  const { data: detailData, isLoading: isLoadingAssessment, error } = useDefenseAssessmentDetailQuery(id, canRead);
  const { data: placementData, isLoading: isLoadingPlacement } = usePlacementDetailQuery(detailData?.internship_placement_id || null, !!detailData?.internship_placement_id);

  const isLoading = isLoadingAssessment || isLoadingPlacement;

  const studentData = placementData?.student || detailData?.internship_placement?.student;
  const studentName = studentData?.full_name ?? "Siswa PKL";
  const studentNis = studentData?.student_number ?? "-";
  const studentClass = studentData?.class?.name ?? "-";
  const studentMajor = studentData?.class?.major?.name ?? "-";
  const templateName = detailData?.school_assessment_template?.name ?? "Rubrik Sekolah";
  const totalScore = Number(detailData?.total_score ?? 0);
  const scoresList = detailData?.scores ?? [];

  const getScoreBadge = (score: number) => {
    if (score >= 85) return <Badge variant="success">Sangat Baik (A)</Badge>;
    if (score >= 75) return <Badge variant="info">Baik (B)</Badge>;
    if (score >= 60) return <Badge variant="warning">Cukup (C)</Badge>;
    return <Badge variant="danger">Kurang (D)</Badge>;
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/school/assessments">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Detail penilaian"
          subtitle="Rincian hasil evaluasi penguji sekolah, penguasaan materi, dan pembobotan skor."
          backUrl="/dashboard/school/assessments"
          icon={Award}
          action={
            canUpdate && (
              <Link href={`/dashboard/school/assessments/${id}/edit`}>
                <Button variant="teal-internity" className="flex items-center gap-1.5 shrink-0 cursor-pointer">
                  <Edit3 size={15} />
                  Edit Nilai Sekolah
                </Button>
              </Link>
            )
          }
        />

        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 bg-white border border-slate-200 rounded-xl shadow-2xs">
            <Loader2 className="animate-spin text-teal-internity h-9 w-9 mb-3" />
            <p className="text-sm font-medium text-slate-500">Memuat rincian evaluasi penilaian...</p>
          </div>
        ) : error || !detailData ? (
          <div className="p-8 text-center bg-white border border-slate-200 rounded-xl shadow-2xs space-y-3">
            <Award size={36} className="text-red-600 mx-auto opacity-70" />
            <h3 className="text-base font-bold text-navy-internity">Data Penilaian Tidak Ditemukan</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              penilaian dengan ID ini tidak dapat diakses atau telah dihapus.
            </p>
            <Link href="/dashboard/school/assessments">
              <Button variant="outline" size="sm">
                Kembali ke Daftar Penilaian
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header Profil Siswa & Skor Utama */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Info Siswa */}
              <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-teal-internity/10 text-teal-internity rounded-xl shrink-0">
                    <User size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-navy-internity">{studentName}</h3>
                    <p className="text-xs text-slate-500 font-mono">
                      NIS: {studentNis}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      Kelas: {studentClass}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      Jurusan: {studentMajor}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 text-xs">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Layers size={15} className="text-teal-internity shrink-0" />
                    <span>Rubrik: <strong className="text-navy-internity">{templateName}</strong></span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Calendar size={15} className="text-teal-internity shrink-0" />
                    <span>Tanggal Penilaian: <strong className="text-navy-internity">{formatDate(detailData.created_at)}</strong></span>
                  </div>
                </div>
              </div>

              {/* Skor Total Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider font-semibold text-slate-500">
                    Total Skor Sekolah
                  </span>
                  <Award size={20} className="text-teal-internity" />
                </div>

                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold font-mono tracking-tight text-navy-internity">
                      {totalScore.toFixed(1)}
                    </span>
                    <span className="text-sm font-semibold text-slate-500">/ 100</span>
                  </div>
                  <div className="mt-2">
                    {getScoreBadge(totalScore)}
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-2 border-t border-slate-200">
                  <CheckCircle2 size={13} className="text-teal-internity shrink-0" />
                  <span>Kalkulasi akumulasi berbobot resmi</span>
                </div>
              </div>
            </div>

            {/* Rincian Aspek Kriteria Penilaian */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/40 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap size={18} className="text-teal-internity" />
                  <h4 className="text-sm font-bold text-navy-internity">
                    Rincian Kriteria & Pembobotan Nilai
                  </h4>
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {scoresList.length} Aspek Dinilai
                </span>
              </div>

              {scoresList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Rincian aspek kriteria penilaian belum tersedia.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12 text-center">No</TableHead>
                        <TableHead>Aspek / Kompetensi penilaian</TableHead>
                        <TableHead className="w-28 text-center">Bobot</TableHead>
                        <TableHead className="w-28 text-right">Skor Aspek</TableHead>
                        <TableHead className="w-32 text-right">Skor Terbobot</TableHead>
                        <TableHead className="min-w-60">Catatan Penguji</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {scoresList.map((item, index) => {
                        const scoreNum = Number(item.score ?? 0);
                        const weightNum = Number(item.weight ?? 0);
                        const weightedScore = weightNum > 0 ? (scoreNum * weightNum) / 100 : scoreNum;

                        return (
                          <TableRow key={item.id ?? index}>
                            <TableCell className="text-center font-mono text-xs text-slate-500">
                              {index + 1}
                            </TableCell>
                            <TableCell className="font-semibold text-navy-internity text-xs">
                              {item.component_name ?? `Aspek #${index + 1}`}
                            </TableCell>
                            <TableCell className="text-center font-mono text-xs text-slate-500">
                              {weightNum > 0 ? `${weightNum}%` : "-"}
                            </TableCell>
                            <TableCell className="text-right font-mono font-bold text-xs text-navy-internity">
                              {scoreNum.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right font-mono font-bold text-xs text-teal-internity">
                              {weightNum > 0 ? weightedScore.toFixed(2) : scoreNum.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-xs text-slate-500">
                              {item.notes ? (
                                <div className="p-2 rounded bg-slate-50 border border-slate-200/70 text-navy-internity/90 text-xs">
                                  {item.notes}
                                </div>
                              ) : (
                                <span className="italic text-slate-500/60">-</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>

            {/* Catatan Kesimpulan Dewan Penguji */}
            {detailData.notes && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-2">
                <div className="flex items-center gap-2 text-navy-internity font-bold text-sm">
                  <MessageSquare size={16} className="text-teal-internity" />
                  <span>Catatan & Evaluasi Dewan Penguji</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-navy-internity leading-relaxed whitespace-pre-wrap">
                  {detailData.notes}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
