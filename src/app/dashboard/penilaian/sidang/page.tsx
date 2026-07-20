"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { useAssessmentTemplateDetailQuery } from "@/hooks/queries/useAssessmentQueries";
import { useSubmitAssessmentMutation } from "@/hooks/mutations/useAssessmentMutations";
import Toast from "@/components/ui/Toast";
import { Loader2, Award, ClipboardCheck, AlertTriangle, BookOpen, User, CheckCircle2 } from "lucide-react";

export default function PenilaianSidangPage() {
  const { user: currentUser, hasRole } = useAuth();
  
  // Placements list query (only active or completed placements)
  const { data: placementsRes, isLoading: isLoadingPlacements } = usePlacementsQuery(
    1,
    1000,
    "",
    "",
    "",
    "",
    "" // all statuses to allow grading
  );

  const placements = useMemo(() => {
    return placementsRes?.data || [];
  }, [placementsRes]);

  // Selected placement state
  const [selectedPlacementId, setSelectedPlacementId] = useState<number | null>(null);

  // Active placement details
  const activePlacement = useMemo(() => {
    if (!selectedPlacementId) return null;
    return placements.find((p: any) => p.id === selectedPlacementId) || null;
  }, [selectedPlacementId, placements]);

  // Fetch assessment template items for the placement
  const templateId = activePlacement?.assessment_template?.id;
  const { data: templateData, isLoading: isLoadingTemplate } = useAssessmentTemplateDetailQuery(
    templateId,
    !!templateId
  );

  // Form State
  const [scores, setScores] = useState<Record<number, { score: string; notes: string }>>({});
  const [overallNotes, setOverallNotes] = useState("");
  
  // Toast Alert State
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success"
  });

  const submitMutation = useSubmitAssessmentMutation();

  // Reset/Initialize scores when template items load
  useEffect(() => {
    if (templateData?.items) {
      const initial: Record<number, { score: string; notes: string }> = {};
      templateData.items.forEach((item: any) => {
        initial[item.id] = { score: "", notes: "" };
      });
      setScores(initial);
      setOverallNotes("");
    }
  }, [templateData]);

  // Check if today is before the internship period end date
  const isLockedByDate = useMemo(() => {
    if (!activePlacement?.end_date) return false;
    const today = new Date().toISOString().split("T")[0];
    return today < activePlacement.end_date;
  }, [activePlacement]);

  const handleScoreChange = (itemId: number, value: string, maxScore: number) => {
    // Sanitization: Allow empty or valid number
    if (value !== "" && isNaN(Number(value))) return;
    
    setScores(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        score: value
      }
    }));
  };

  const handleNoteChange = (itemId: number, value: string) => {
    setScores(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        notes: value
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacementId || !templateData?.items) return;

    // Validate date lock
    if (isLockedByDate) {
      setToast({
        isOpen: true,
        title: "Penilaian Dikunci",
        message: "Pengisian nilai PKL hanya diperbolehkan setelah periode PKL resmi berakhir.",
        type: "error"
      });
      return;
    }

    // Validate that all items are filled and valid
    const formattedScores = [];
    for (const item of templateData.items) {
      const entry = scores[item.id];
      if (!entry || entry.score === "") {
        setToast({
          isOpen: true,
          title: "Formulir Belum Lengkap",
          message: `Nilai komponen "${item.component_name}" wajib diisi.`,
          type: "error"
        });
        return;
      }
      
      const numScore = Number(entry.score);
      if (numScore < 0 || numScore > Number(item.maximum_score)) {
        setToast({
          isOpen: true,
          title: "Skor Melebihi Batas",
          message: `Nilai "${item.component_name}" tidak boleh melebihi batas maksimum (${item.maximum_score}).`,
          type: "error"
        });
        return;
      }

      formattedScores.push({
        template_item_id: item.id,
        score: numScore,
        notes: entry.notes || undefined
      });
    }

    try {
      await submitMutation.mutateAsync({
        internship_placement_id: selectedPlacementId,
        scores: formattedScores,
        notes: overallNotes || undefined
      });

      setToast({
        isOpen: true,
        title: "Berhasil Menyimpan",
        message: "Penilaian sidang internal sekolah berhasil disimpan.",
        type: "success"
      });

      // Clear selection after short delay
      
        setSelectedPlacementId(null);
        setScores({});
        setOverallNotes("");
      

    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal menyimpan penilaian.";
      setToast({
        isOpen: true,
        title: "Gagal Menyimpan",
        message: errMsg,
        type: "error"
      });
    }
  };

  return (
    <div className="w-full space-y-6">
      <Toast
        isOpen={toast.isOpen}
        title={toast.title}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
      />
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Award size={24} className="text-zinc-500 shrink-0" />
            Penilaian Sidang PKL
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Gunakan halaman ini untuk melakukan penilaian ujian sidang/evaluasi internal sekolah oleh Guru Penguji (Kaprog).
          </p>
        </div>
      </div>

      {/* Select Student Placement Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-base md:text-lg font-bold text-zinc-950 mb-4 flex items-center gap-2">
          <User className="text-zinc-500 h-5 w-5" />
          Pilih Siswa & Penempatan Magang
        </h2>

        {isLoadingPlacements ? (
          <div className="flex items-center justify-center py-6 text-zinc-500">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span className="text-sm md:text-base">Memuat data penempatan...</span>
          </div>
        ) : placements.length === 0 ? (
          <div className="text-center py-6 text-sm md:text-base text-zinc-500">
            Tidak ada data penempatan aktif yang tersedia.
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
                Nama Siswa / Lokasi PKL
              </label>
              <select
                value={selectedPlacementId || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedPlacementId(val ? Number(val) : null);
                }}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
              >
                <option value="">-- Pilih Siswa Penempatan --</option>
                {placements.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.student?.full_name} ({p.student?.student_number}) - {p.company?.name || "Wirausaha Mandiri"} [{p.status}]
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Scoring Form */}
      {selectedPlacementId && activePlacement && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          {/* Date Lock Notice */}
          {isLockedByDate ? (
            <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 p-4 flex gap-3 text-amber-800">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <p className="text-sm md:text-base font-bold">Pengisian Nilai Dikunci Sementara</p>
                <p className="text-sm text-amber-700 mt-0.5">
                  Berdasarkan aturan bisnis, pengisian nilai PKL hanya diperbolehkan setelah tanggal selesai masa PKL ({activePlacement.end_date}). Penilaian akan otomatis terbuka setelah tanggal tersebut.
                </p>
              </div>
            </div>
          ) : (
            <div className="mb-6 rounded-xl bg-zinc-50 border border-zinc-200 p-4 flex gap-3 text-zinc-800">
              <ClipboardCheck className="h-5 w-5 shrink-0 text-zinc-700" />
              <div>
                <p className="text-sm md:text-base font-bold">Ketentuan Penilaian Internal Sekolah</p>
                <p className="text-sm text-zinc-500 mt-0.5">
                  Sumber penilaian ini diset otomatis sebagai <strong>Sekolah</strong>. Pastikan skor yang dimasukkan tidak melebihi nilai maksimal per komponen template penilaian.
                </p>
              </div>
            </div>
          )}

          {/* Placement Details Review */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 pb-6 border-b border-zinc-100 text-sm md:text-base">
            <div>
              <p className="text-zinc-500">Nama Siswa</p>
              <p className="font-semibold text-zinc-900">{activePlacement.student?.full_name}</p>
            </div>
            <div>
              <p className="text-zinc-500">NIS / Nomor Induk</p>
              <p className="font-semibold text-zinc-900">{activePlacement.student?.student_number}</p>
            </div>
            <div>
              <p className="text-zinc-500">Lokasi Penempatan Magang</p>
              <p className="font-semibold text-zinc-900">{activePlacement.company?.name || "Wirausaha Mandiri"}</p>
            </div>
            <div>
              <p className="text-zinc-500">Template Penilaian Jurusan</p>
              <p className="font-semibold text-zinc-900">{activePlacement.assessment_template?.name || "-"}</p>
            </div>
            <div>
              <p className="text-zinc-500">Periode Pelaksanaan PKL</p>
              <p className="font-semibold text-zinc-900">{activePlacement.start_date} s.d. {activePlacement.end_date}</p>
            </div>
            <div>
              <p className="text-zinc-500">Guru Pembimbing Sekolah</p>
              <p className="font-semibold text-zinc-900">{activePlacement.school_supervisor?.full_name}</p>
            </div>
          </div>

          {/* Template Loading or Form Display */}
          {isLoadingTemplate ? (
            <div className="flex items-center justify-center py-6 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat komponen penilaian...</span>
            </div>
          ) : !templateData?.items || templateData.items.length === 0 ? (
            <div className="text-center py-6 text-sm text-zinc-500">
              Komponen penilaian untuk template magang ini tidak ditemukan. Silakan hubungi admin sekolah untuk mengonfigurasi.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-2">
                <BookOpen className="text-zinc-700 h-5 w-5" />
                Komponen Penilaian Sidang
              </h3>

              <div className="space-y-4">
                {templateData.items.map((item: any) => {
                  const entry = scores[item.id] || { score: "", notes: "" };
                  const maxVal = Number(item.maximum_score);
                  const isExceeded = entry.score !== "" && Number(entry.score) > maxVal;

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 flex flex-col md:flex-row md:items-start justify-between gap-4 transition hover:bg-zinc-50"
                    >
                      <div className="flex-1 space-y-1">
                        <span className="text-sm md:text-base font-bold text-zinc-900">
                          {item.component_name}
                        </span>
                        <div className="flex flex-wrap gap-2 text-xs md:text-sm text-zinc-500">
                          <span>Bobot: <strong>{item.weight}%</strong></span>
                          <span>|</span>
                          <span>Batas Maksimal: <strong className="text-zinc-800">{item.maximum_score}</strong></span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 w-full md:w-80 shrink-0">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Skor"
                            value={entry.score}
                            disabled={isLockedByDate}
                            onChange={(e) => handleScoreChange(item.id, e.target.value, maxVal)}
                            className={`w-28 rounded-lg border px-3 py-2 text-center text-sm md:text-base font-bold transition focus:outline-none ${
                              isExceeded 
                                ? "border-red-500 bg-red-50 text-red-700 focus:border-red-500" 
                                : "border-zinc-200 bg-white text-zinc-900 focus:border-zinc-400"
                            }`}
                          />
                          <span className="text-sm text-zinc-400">/ {item.maximum_score}</span>
                        </div>

                        <input
                          type="text"
                          placeholder="Catatan kecil (opsional)"
                          value={entry.notes}
                          disabled={isLockedByDate}
                          onChange={(e) => handleNoteChange(item.id, e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none transition"
                        />

                        {isExceeded && (
                          <span className="text-sm text-red-600 font-medium">
                            Skor tidak boleh melebihi {item.maximum_score}!
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Overall Notes */}
              <div className="space-y-1.5 pt-4">
                <label className="block text-sm md:text-base font-semibold text-zinc-700">
                  Catatan Keseluruhan (Evaluasi Sidang)
                </label>
                <textarea
                  placeholder="Ketik catatan evaluasi keseluruhan ujian sidang di sini..."
                  rows={4}
                  value={overallNotes}
                  disabled={isLockedByDate}
                  onChange={(e) => setOverallNotes(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm md:text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:outline-none transition"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlacementId(null);
                    setScores({});
                    setOverallNotes("");
                  }}
                  className="rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 px-5 py-2.5 text-sm md:text-base font-semibold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isLockedByDate || submitMutation.isPending}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-6 py-2.5 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
                >
                  {submitMutation.isPending ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      Simpan Nilai Sidang
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
