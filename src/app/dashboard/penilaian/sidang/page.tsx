"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { 
  useSchoolAssessmentTemplateDetailQuery, 
  useSchoolAssessmentsQuery 
} from "@/hooks/queries/useSchoolAssessmentQueries";
import { useSubmitSchoolAssessmentMutation } from "@/hooks/mutations/useSchoolAssessmentMutations";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";

import { 
  Award, 
  Search, 
  CheckCircle2, 
  Lock, 
  User, 
  Save, 
  FileText, 
  BookOpen, 
  AlertCircle 
} from "lucide-react";

export default function SchoolSidangAssessmentsPage() {
  const { user, isLoading: authLoading, hasRole, hasPermission } = useAuth();

  // Search State
  const [search, setSearch] = useState("");

  // Scoring Modal State
  const [selectedPlacement, setSelectedPlacement] = useState<any>(null);
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});

  // Alert State
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: "success" | "error" | "warning" | "info";
  }>({
    isOpen: false,
    title: "",
    message: "",
    variant: "info"
  });

  const showAlert = (title: string, message: string, variant: "success" | "error" | "warning" | "info" = "info") => {
    setAlertConfig({ isOpen: true, title, message, variant });
  };

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  // Check Permissions
  const canAssessSidang = hasRole("Super Admin") || hasRole("Kaprog/Kaprodi") || hasRole("Pembimbing Sekolah") || hasRole("Guru") || hasPermission("school-assessment-templates:read");

  // Fetch active placements
  const { data: placementsRes, isLoading: isLoadingPlacements } = usePlacementsQuery(
    1,
    1000,
    search,
    "",
    "",
    "",
    "Active",
    !authLoading && canAssessSidang
  );

  const placementsList = placementsRes?.data || [];

  // Fetch completed school assessments history
  const { data: schoolAssessmentsList = [], refetch: refetchAssessments } = useSchoolAssessmentsQuery(
    {},
    !authLoading && canAssessSidang
  );

  // Template Detail query for selected placement
  const templateId = selectedPlacement?.school_assessment_template?.id || selectedPlacement?.school_assessment_template_id;
  const { data: templateDetail, isLoading: isLoadingTemplateDetail } = useSchoolAssessmentTemplateDetailQuery(
    templateId,
    Boolean(selectedPlacement && templateId)
  );

  const submitMutation = useSubmitSchoolAssessmentMutation();

  const handleOpenScoringModal = (placement: any) => {
    setSelectedPlacement(placement);
    setScoresMap({});
  };

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap(prev => ({ ...prev, [itemId]: num }));
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacement || !templateId) {
      showAlert("Validasi Gagal", "Placement siswa tidak memiliki Template Penilaian Sidang yang valid.", "warning");
      return;
    }

    const items = templateDetail?.items || [];
    if (items.length === 0) {
      showAlert("Validasi Gagal", "Template sidang belum memiliki kriteria aspek.", "warning");
      return;
    }

    for (const item of items) {
      if (scoresMap[item.id] === undefined || scoresMap[item.id] === null) {
        showAlert("Validasi Gagal", `Skor untuk aspek '${item.aspect || item.name}' wajib diisi.`, "warning");
        return;
      }
    }

    const payload = {
      internship_placement_id: selectedPlacement.id,
      school_assessment_template_id: Number(templateId),
      scores: items.map((i: any) => ({
        school_assessment_template_item_id: i.id,
        score: Number(scoresMap[i.id]) || 0
      }))
    };

    try {
      await submitMutation.mutateAsync(payload);
      showAlert("Penilaian Berhasil", `Nilai ujian sidang untuk ${selectedPlacement.student?.full_name} berhasil disimpan!`, "success");
      setSelectedPlacement(null);
      refetchAssessments();
    } catch (err: any) {
      showAlert("Gagal Menyimpan", err.response?.data?.message || "Terjadi kesalahan saat menyimpan nilai sidang.", "error");
    }
  };

  if (!canAssessSidang) {
    return (
      <div className="p-8 text-center bg-white rounded-lg border border-zinc-200">
        <Lock size={40} className="mx-auto text-red-500 mb-3" />
        <h3 className="font-bold text-zinc-900 text-lg">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 mt-1">Anda tidak memiliki izin untuk menginput Nilai Ujian Sidang PKL.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-lg border border-zinc-200 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 flex items-center gap-2">
            <BookOpen size={20} className="text-blue-600" />
            Penilaian Ujian Sidang PKL (Sekolah)
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Input skor ujian sidang presentasi & laporan PKL siswa oleh penguji/guru sekolah.
          </p>
        </div>
      </div>

      {/* Filter Search */}
      <div className="flex items-center justify-between bg-zinc-50/60 p-3 rounded-lg border border-zinc-200">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3 top-2.5 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa atau NIS..."
            className="pl-9 bg-white"
          />
        </div>
      </div>

      {/* Table Placements for Sidang */}
      <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NAMA SISWA</TableHead>
              <TableHead>JURUSAN</TableHead>
              <TableHead>TEMPLATE SIDANG</TableHead>
              <TableHead>STATUS PENILAIAN</TableHead>
              <TableHead className="text-right">AKSI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingPlacements ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Memuat data penempatan siswa...
                </TableCell>
              </TableRow>
            ) : placementsList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Belum ada siswa penempatan aktif.
                </TableCell>
              </TableRow>
            ) : (
              placementsList.map((p: any) => {
                const existingAssessment = schoolAssessmentsList.find((a: any) => a.internship_placement_id === p.id);
                const isEvaluated = Boolean(existingAssessment);
                const templateName = p.school_assessment_template?.name || p.assessment_template?.name || "-";

                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-bold text-zinc-900">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                          <User size={16} />
                        </div>
                        <div>
                          <span>{p.student?.full_name || "Siswa"}</span>
                          <span className="block text-[11px] font-mono font-normal text-zinc-500">
                            NIS: {p.student?.student_number || "-"}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-700 font-medium">
                      {p.student?.major?.name || "Program Keahlian"}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-zinc-800">
                      {templateName}
                    </TableCell>
                    <TableCell className="text-xs">
                      {isEvaluated ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 size={12} /> Sudah Dinilai (Skor: {existingAssessment?.total_score || "-"})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-bold text-zinc-600 border border-zinc-200">
                          Belum Dinilai
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex justify-end">
                        <Button
                          variant={isEvaluated ? "outline" : "solid"}
                          size="sm"
                          onClick={() => handleOpenScoringModal(p)}
                          className="flex items-center gap-1.5 cursor-pointer"
                        >
                          <Award size={14} />
                          {isEvaluated ? "Sunting Nilai" : "Beri Nilai Sidang"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal Scoring Sidang */}
      <Modal
        isOpen={Boolean(selectedPlacement)}
        onClose={() => setSelectedPlacement(null)}
        title={`Input Nilai Sidang PKL: ${selectedPlacement?.student?.full_name || "Siswa"}`}
        size="lg"
      >
        <form onSubmit={handleSubmitScore} className="space-y-4">
          <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs space-y-1">
            <span className="font-bold text-zinc-900 block">
              Template Penilaian Sidang: {selectedPlacement?.school_assessment_template?.name || selectedPlacement?.assessment_template?.name || "Standard Sekolah"}
            </span>
            <span className="text-zinc-500 block">
              Program Keahlian: {selectedPlacement?.student?.major?.name || "-"}
            </span>
          </div>

          {isLoadingTemplateDetail ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              Memuat item kriteria sidang...
            </div>
          ) : templateDetail?.items ? (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                  Kriteria Aspek Sidang ({templateDetail.items.length} Aspek)
                </span>
                <span className="text-xs font-semibold text-zinc-500">Rentang Skor: 0 - 100</span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {templateDetail.items.map((item: any, idx: number) => (
                  <div key={item.id} className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                        <span className="text-blue-600">#{idx + 1}</span> {item.aspect || item.name}
                      </span>
                      <span className="text-[11px] text-zinc-500 block">
                        Bobot Persentase: <strong className="text-zinc-700">{item.weight}%</strong>
                      </span>
                    </div>

                    <div className="w-full md:w-32 flex items-center gap-2 shrink-0">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={scoresMap[item.id] !== undefined ? scoresMap[item.id] : ""}
                        onChange={(e) => handleScoreChange(item.id, e.target.value)}
                        placeholder="Nilai (0-100)"
                        className="bg-white font-bold text-center text-sm"
                        required
                      />
                      <span className="text-xs font-bold text-zinc-400">/ 100</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-red-500">
              Gagal memuat kriteria aspek template sidang.
            </div>
          )}

          <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedPlacement(null)}
              disabled={submitMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={submitMutation.isPending || !templateDetail}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              {submitMutation.isPending ? "Menyimpan..." : "Simpan Nilai Sidang"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Alert Modal */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant}
      />
    </div>
  );
}
