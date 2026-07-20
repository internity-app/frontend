"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { useAssessmentTemplateDetailQuery } from "@/hooks/queries/useAssessmentQueries";
import { useSubmitCompanyAssessmentMutation } from "@/hooks/mutations/useCompanyAssessmentMutations";
import Toast from "@/components/ui/Toast";
import { 
  Loader2, 
  Award, 
  ClipboardCheck, 
  AlertTriangle, 
  BookOpen, 
  User, 
  CheckCircle2, 
  Download, 
  Upload,
  FileText
} from "lucide-react";

export default function CompanyAssessmentsPage() {
  const { user: currentUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Placements query (only active placements under the company)
  const { data: placementsRes, isLoading: isLoadingPlacements } = usePlacementsQuery(
    1,
    1000,
    "",
    "",
    "",
    "",
    "Active"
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

  const submitMutation = useSubmitCompanyAssessmentMutation();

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

  // Check if today is before the internship period end date (Global Period Lock)
  const isLockedByDate = useMemo(() => {
    if (!activePlacement?.end_date) return false;
    const today = new Date().toISOString().split("T")[0];
    return today < activePlacement.end_date;
  }, [activePlacement]);

  const handleScoreChange = (itemId: number, value: string, maxScore: number) => {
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

  // CSV Download template handler
  const handleDownloadTemplate = () => {
    if (!templateData?.items) return;
    let csv = "\uFEFF"; // UTF-8 BOM
    csv += "Item ID,Nama Komponen,Nilai Maksimum,Skor (Wajib Diisi),Catatan (Opsional)\n";
    templateData.items.forEach((item: any) => {
      csv += `${item.id},"${item.component_name}",${item.maximum_score},,\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Template_Nilai_${activePlacement?.student?.full_name || "Siswa"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setToast({
      isOpen: true,
      title: "Template Diunduh",
      message: "Template penilaian industri berhasil dibuat dan diunduh.",
      type: "success"
    });
  };

  // CSV Import file handler
  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split("\n");
        const newScores = { ...scores };
        let loadedCount = 0;
        let hasErrors = false;

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          // Split by comma ignoring commas inside quotes
          const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
          if (columns.length >= 4) {
            const itemId = Number(columns[0].replace(/"/g, ''));
            const maxValStr = columns[2].replace(/"/g, '');
            const scoreStr = columns[3].replace(/"/g, '').trim();
            const noteStr = columns[4]?.replace(/"/g, '').trim() || "";

            if (itemId && scoreStr !== "") {
              const scoreNum = Number(scoreStr);
              const maxVal = Number(maxValStr);
              if (isNaN(scoreNum) || scoreNum < 0 || scoreNum > maxVal) {
                hasErrors = true;
                continue;
              }
              newScores[itemId] = {
                score: scoreStr,
                notes: noteStr
              };
              loadedCount++;
            }
          }
        }

        if (loadedCount > 0) {
          setScores(newScores);
          setToast({
            isOpen: true,
            title: "Impor Sukses",
            message: `Berhasil mengimpor ${loadedCount} nilai dari file CSV.${hasErrors ? " Beberapa baris dengan nilai tidak valid dilewati." : ""}`,
            type: hasErrors ? "error" : "success"
          });
        } else {
          setToast({
            isOpen: true,
            title: "Gagal Impor",
            message: "Tidak ada baris nilai valid yang berhasil dibaca dari CSV.",
            type: "error"
          });
        }
      } catch (err) {
        setToast({
          isOpen: true,
          title: "Gagal Membaca File",
          message: "Format CSV tidak valid atau rusak.",
          type: "error"
        });
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // Reset input file
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacementId || !templateData?.items) return;

    if (isLockedByDate) {
      setToast({
        isOpen: true,
        title: "Penilaian Dikunci",
        message: "Pengisian nilai kinerja magang hanya diperbolehkan setelah periode PKL resmi berakhir.",
        type: "error"
      });
      return;
    }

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
        message: "Penilaian kinerja industri berhasil disimpan.",
        type: "success"
      });

      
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
            Input Nilai Kinerja Lapangan (Perusahaan)
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Evaluasi kinerja magang siswa di perusahaan Anda. Anda dapat menginput nilai secara manual atau mengimpor file CSV rubrik.
          </p>
        </div>
      </div>

      {/* Select Student Placement Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-base md:text-lg font-bold text-zinc-950 mb-4 flex items-center gap-2">
          <User className="text-zinc-500 h-5 w-5" />
          Pilih Siswa Magang Aktif
        </h2>

        {isLoadingPlacements ? (
          <div className="flex items-center justify-center py-6 text-zinc-500">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span className="text-sm md:text-base">Memuat data siswa...</span>
          </div>
        ) : placements.length === 0 ? (
          <div className="text-center py-6 text-sm md:text-base text-zinc-500">
            Tidak ada siswa magang aktif yang terdaftar di perusahaan Anda.
          </div>
        ) : (
          <div>
            <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
              Nama Siswa Magang
            </label>
            <select
              value={selectedPlacementId || ""}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedPlacementId(val ? Number(val) : null);
              }}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
            >
              <option value="">-- Pilih Siswa Magang --</option>
              {placements.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.student?.full_name} ({p.student?.student_number}) - Periode PKL Selesai: {p.end_date}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Scoring Form */}
      {selectedPlacementId && activePlacement && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          {/* Global Date Period Lock Notice */}
          {isLockedByDate ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex gap-3 text-amber-800">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <p className="text-sm md:text-base font-bold">Penilaian Belum Tersedia (Kunci Periode Global)</p>
                <p className="text-sm text-amber-700 mt-0.5">
                  Berdasarkan aturan bisnis, pengisian nilai PKL akhir hanya diperbolehkan setelah tanggal selesai periode PKL resmi berakhir ({activePlacement.end_date}). Hal ini untuk mencegah manipulasi nilai di tengah masa magang yang berjalan aktif.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex gap-3 text-zinc-800">
                <ClipboardCheck className="h-5 w-5 shrink-0 text-zinc-700" />
                <div>
                  <p className="text-sm md:text-base font-bold">Opsi Penginputan Nilai</p>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    Silakan isi secara langsung pada kolom di bawah atau gunakan berkas Excel/CSV template untuk proses impor.
                  </p>
                </div>
              </div>

              {/* Import/Export buttons */}
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 px-3.5 py-2 text-sm font-semibold text-zinc-700 transition"
                >
                  <Download size={16} />
                  Unduh Template CSV
                </button>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 text-sm font-semibold transition"
                >
                  <Upload size={16} />
                  Unggah File CSV
                </button>
              </div>
            </div>
          )}

          {/* Student Overview details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6 border-b border-zinc-100 text-sm md:text-base">
            <div>
              <p className="text-zinc-500">Nama Siswa Magang</p>
              <p className="font-semibold text-zinc-900">{activePlacement.student?.full_name}</p>
            </div>
            <div>
              <p className="text-zinc-500">Nomor Induk Siswa (NIS)</p>
              <p className="font-semibold text-zinc-900">{activePlacement.student?.student_number}</p>
            </div>
            <div>
              <p className="text-zinc-500">Periode Magang Aktif</p>
              <p className="font-semibold text-zinc-900">{activePlacement.start_date} s.d. {activePlacement.end_date}</p>
            </div>
            <div>
              <p className="text-zinc-500">Jurusan Keahlian</p>
              <p className="font-semibold text-zinc-900">{activePlacement.student?.class?.major?.name || "-"}</p>
            </div>
          </div>

          {/* Dynamic rubrics list */}
          {isLoadingTemplate ? (
            <div className="flex items-center justify-center py-6 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat komponen penilaian...</span>
            </div>
          ) : !templateData?.items || templateData.items.length === 0 ? (
            <div className="text-center py-6 text-sm text-zinc-500 border border-dashed border-zinc-200 rounded-xl">
              Komponen penilaian industri tidak tersedia. Silakan hubungi koordinator sekolah.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-2">
                <BookOpen className="text-zinc-700 h-5 w-5" />
                Komponen Rubrik Penilaian Industri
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
                          <span>Bobot Penilaian: <strong>{item.weight}%</strong></span>
                          <span>|</span>
                          <span>Skor Maksimal: <strong className="text-zinc-800">{item.maximum_score}</strong></span>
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
                  Evaluasi & Umpan Balik Keseluruhan Perusahaan
                </label>
                <textarea
                  placeholder="Ketik catatan evaluasi perkembangan siswa secara keseluruhan selama magang..."
                  rows={4}
                  value={overallNotes}
                  disabled={isLockedByDate}
                  onChange={(e) => setOverallNotes(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm md:text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:outline-none transition"
                />
              </div>

              {/* Action buttons */}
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
                      Simpan Nilai Industri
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
