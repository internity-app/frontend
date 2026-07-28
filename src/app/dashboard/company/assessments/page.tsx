"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import { toast } from "@/lib/toast";
import { placementService, assessmentService } from "@/services";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import { CheckCircle2, AlertTriangle, Award, User, Save, Layers } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { InternshipPlacement, AssessmentTemplate, AssessmentTemplateItem, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";

export default function CompanyAssessmentsPage() {
  const { user, isLoading: authLoading, hasRole, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Penilaian Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isSuperAdmin = hasRole("Super Admin");


  // Search & Filter State using custom usePagination hook
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const { currentPage, perPage, goToPage } = usePagination();

  // Scoring Modal State using custom useModalState hook
  const { isOpen: isModalOpen, selectedData: selectedPlacement, setSelectedData: setSelectedPlacement, openEdit: openScoringModal, closeModal } = useModalState<InternshipPlacement>();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});

  // Queries
  const canRead = isSuperAdmin || hasPermission("industry-assessments:read");
  const canCreate = isSuperAdmin || hasPermission("industry-assessments:create");
  const canUpdate = isSuperAdmin || hasPermission("industry-assessments:update");

  // Manual States
  const [placementsList, setPlacementsList] = useState<InternshipPlacement[]>([]);
  const [paginationMeta, setPaginationMetaState] = useState<PaginatedMeta>({ current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [templatesList, setTemplatesList] = useState<AssessmentTemplate[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);

  const [companyAssessmentsList, setCompanyAssessmentsList] = useState<Record<string, unknown>[]>([]);
  const [isSubmitPending, setIsSubmitPending] = useState(false);
  const isSubmitPendingRef = useRef(false);

  // 1. Fetch Placements
  const fetchPlacements = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = {
        page: currentPage,
        per_page: perPage,
        status: "Active"
      };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const res = await placementService.getPlacements(params);
      setPlacementsList(res.data?.data || []);
      const meta = res.data?.meta || { current_page: currentPage, last_page: 1, total: (res.data?.data || []).length, per_page: perPage, from: 1, to: (res.data?.data || []).length };
      setPaginationMetaState(meta);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, [currentPage, perPage, debouncedSearch, authLoading, canRead]);

  // Async option fetcher for Template Selector
  const fetchTemplateOptions = useCallback(async (query: string) => {
    const res = await assessmentService.getCompanyTemplates({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((t: AssessmentTemplate) => ({
      value: String(t.id),
      label: `${t.name} (${t.items?.length || 0} Aspek Kriteria)`,
      raw: t as unknown as Record<string, unknown>
    }));
  }, []);

  // 2. Fetch Templates
  const fetchTemplates = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingTemplates(true);
      const params: Record<string, unknown> = {
        page: 1,
        per_page: DEFAULT_PAGE_SIZE
      };
      const res = await assessmentService.getCompanyTemplates(params);
      setTemplatesList(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [authLoading, canRead]);

  // 3. Fetch Completed Assessments History
  const fetchAssessments = async () => {
    if (authLoading || !canRead) return;
    try {
      const res = await assessmentService.getCompanyAssessments();
      setCompanyAssessmentsList(res.data?.data || []);
    } catch (err) {
      console.error("Gagal mengambil data penilaian industri:", err);
      setCompanyAssessmentsList([]);
    }
  };

  useEffect(() => {
    fetchAssessments();
  }, [authLoading, canRead]);

  const [isLoadingScores, setIsLoadingScores] = useState(false);

  // Handle open modal scoring for a placement
  const handleOpenScoringModal = async (placement: InternshipPlacement, existingAssessment?: Record<string, unknown>) => {
    setSelectedPlacement(placement);

    setScoresMap({});
    
    if (existingAssessment) {
      setIsLoadingScores(true);
      setSelectedTemplateId(String(existingAssessment.company_assessment_template_id));
      try {
        const res = await assessmentService.getCompanyAssessmentById(existingAssessment.id as number | string);
        const detail = res.data?.data || res.data;
        if (detail && detail.scores) {
          const initialMap: Record<number, number> = {};
          detail.scores.forEach((s: Record<string, unknown>) => {
            const itemId = (s.company_assessment_template_item_id as number) ?? (s.template_item_id as number);
            if (itemId !== undefined && s.score !== undefined) {
              initialMap[itemId] = Number(s.score);
            }
          });
          setScoresMap(initialMap);
        }
      } catch (err) {
        console.error("Gagal memuat detail nilai:", err);
      } finally {
        setIsLoadingScores(false);
      }
    } else {
      setSelectedTemplateId("");
      setScoresMap({});
    }
  };

  const selectedTemplate = templatesList.find((t: AssessmentTemplate) => String(t.id) === selectedTemplateId);

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap(prev => ({ ...prev, [itemId]: num }));
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitPendingRef.current || !selectedPlacement) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    if (!selectedTemplateId || !selectedTemplate) {
      toast.info("Silakan pilih standar template penilaian PKL terlebih dahulu.");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    const items = selectedTemplate.items || [];
    if (items.length === 0) {
      toast.info("Template yang dipilih belum memiliki item kriteria aspek.");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    // Check all scores entered
    for (const item of items) {
      if (scoresMap[item.id] === undefined || scoresMap[item.id] === null) {
        toast.info(`Skor untuk aspek '${item.component_name || item.aspect || item.name}' wajib diisi.`);
        isSubmitPendingRef.current = false;
        setIsSubmitPending(false);
        return;
      }
    }

    try {
      const payload = {
        internship_placement_id: selectedPlacement.id,
        company_assessment_template_id: Number(selectedTemplateId),
        scores: items.map((i: AssessmentTemplateItem) => ({
          template_item_id: i.id,
          score: Number(scoresMap[i.id]) || 0
        }))
      };

      await assessmentService.createCompanyAssessment(payload);
      toast.success(`Nilai evaluasi PKL untuk ${selectedPlacement.student?.full_name} berhasil disimpan!`);
      setSelectedPlacement(null);
      fetchAssessments();
      fetchPlacements();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan nilai industri.");
    } finally {
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
    }
  };


  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 w-full animate-in fade-in duration-200">

      {/* Header Halaman */}
      <PageHeader
        title="Penilaian Siswa PKL (Industri)"
        subtitle="Berikan nilai evaluasi kinerja, disiplin, dan keahlian teknis siswa PKL menggunakan kriteria standar perusahaan Anda."
        icon={Award}
      />

      {/* Metrik Statistik StatCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Siswa PKL"
          value={placementsList.length}
          icon={User}
        />
        <StatCard
          title="Telah Dinilai"
          value={placementsList.filter((p: InternshipPlacement) => companyAssessmentsList.some((a: Record<string, unknown>) => a.internship_placement_id === p.id)).length}
          icon={CheckCircle2}
        />
        <StatCard
          title="Menunggu Penilaian"
          value={placementsList.filter((p: InternshipPlacement) => !companyAssessmentsList.some((a: Record<string, unknown>) => a.internship_placement_id === p.id)).length}
          icon={AlertTriangle}
        />
      </div>

      {/* Kasus A: Jika Perusahaan Belum Memiliki Template Penilaian (0 Template) */}
      {!isLoadingTemplates && templatesList.length === 0 && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-800">
          <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-sm text-amber-900">Perusahaan Anda Belum Mengatur Standar Template Penilaian</p>
            <p className="leading-relaxed">
              Perusahaan Anda belum mengatur standar kriteria nilai. Minta Admin Pembimbing Anda untuk membuat minimal 1 Template Penilaian di menu <strong>Template Penilaian Industri</strong> agar fitur pemberian nilai terbuka.
            </p>
          </div>
        </div>
      )}

      {/* Card Filter & Search */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="w-full md:w-80">
          <SearchInput
            value={search}
            onChange={(val) => setSearch(val)}
            placeholder="Cari nama siswa atau NIS..."
          />
        </div>
      </div>

      {/* Table Placements for Scoring */}
      <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NAMA SISWA</TableHead>
              <TableHead>SEKOLAH / SISWA</TableHead>
              <TableHead>PERIODE PKL</TableHead>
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
                  Belum ada siswa magang yang ditempatkan di perusahaan Anda.
                </TableCell>
              </TableRow>
            ) : (
              placementsList.map((p: InternshipPlacement) => {
                const existingAssessment = companyAssessmentsList.find((a: Record<string, unknown>) => a.internship_placement_id === p.id);
                const isEvaluated = Boolean(existingAssessment);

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
                      {p.student?.class?.name || "SMK Mitra"}
                    </TableCell>
                    <TableCell className="text-xs text-zinc-600">
                      <span className="font-semibold text-zinc-800">{p.internship_period?.name || "-"}</span>
                    </TableCell>
                    <TableCell className="text-xs">
                      {isEvaluated ? (
                        <Badge variant="success">
                          Sudah Dinilai (Skor: {String(existingAssessment?.total_score || "-")})
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          Belum Dinilai
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex justify-end">
                        <PermissionGate canAccess={canCreate || canUpdate}>
                          <Button
                            variant={isEvaluated ? "outline" : "solid"}
                            size="sm"
                            disabled={templatesList.length === 0}
                            onClick={() => handleOpenScoringModal(p, existingAssessment)}
                            className="flex items-center gap-1.5 cursor-pointer"
                          >
                            <Award size={14} />
                            {isEvaluated ? "Sunting Nilai" : "Beri Nilai Siswa"}
                          </Button>
                        </PermissionGate>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <TablePagination
          current_page={paginationMeta.current_page}
          last_page={paginationMeta.last_page}
          total={paginationMeta.total}
          per_page={paginationMeta.per_page}
          dataCount={placementsList.length}
          onPageChange={(page) => goToPage(page)}
          isLoading={isLoadingPlacements}
        />
      </div>

      {/* Modal Selection & Scoring On-The-Fly */}
      <Modal
        isOpen={Boolean(selectedPlacement)}
        onClose={() => setSelectedPlacement(null)}
        title={`Penilaian Evaluasi PKL: ${selectedPlacement?.student?.full_name || "Siswa"}`}
        size="lg"
      >
        <form onSubmit={handleSubmitScore} className="space-y-5">
          {/* Section 1: Template Selection Dropdown On-The-Fly */}
          <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 space-y-2">
            <AsyncSelect
              label="Pilih Standar Template PKL untuk Siswa ini *"
              placeholder="Ketik untuk mencari template rubrik..."
              value={selectedTemplateId}
              initialLabel={selectedTemplate ? `${selectedTemplate.name} (${selectedTemplate.items?.length || 0} Aspek Kriteria)` : ""}
              onChange={(val, opt) => {
                setSelectedTemplateId(val);
                if (opt?.raw) {
                  const t = opt.raw as unknown as AssessmentTemplate;
                  setTemplatesList((prev) => {
                    if (prev.some((exist) => String(exist.id) === String(t.id))) return prev;
                    return [...prev, t];
                  });
                }
                setScoresMap({});
              }}
              fetchOptions={fetchTemplateOptions}
            />
            <p className="text-[11px] text-zinc-500">
              Template ini akan direkam langsung ke riwayat nilai evaluasi industri siswa.
            </p>
          </div>

          {/* Section 2: Items Aspect Input Scores */}
          {selectedTemplate ? (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                  Kriteria Aspek Penilaian ({selectedTemplate.items?.length || 0} Aspek)
                </span>
                <span className="text-xs font-semibold text-zinc-500">
                  Rentang Skor: 0 - 100
                </span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {selectedTemplate.items?.map((item: AssessmentTemplateItem, idx: number) => (
                  <div key={item.id} className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                        <span className="text-blue-600">#{idx + 1}</span> {item.component_name || item.aspect || item.name}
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
                        value={scoresMap[item.id] !== undefined ? String(scoresMap[item.id]) : ""}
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
            <div className="py-8 text-center border-2 border-dashed border-zinc-200 rounded-lg text-zinc-400 text-xs">
              <Layers size={28} className="mx-auto mb-2 opacity-50" />
              Silakan pilih salah satu template kriteria di atas untuk memunculkan form nilai.
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-end mt-6 pt-4 border-t border-zinc-100 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedPlacement(null)}
              disabled={isSubmitPending}
            >
              Batal
            </Button>
            <PermissionGate canAccess={canCreate || canUpdate}>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                disabled={isSubmitPending || !selectedTemplateId}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} />
                {isSubmitPending ? "Menyimpan Nilai..." : "Simpan Nilai Evaluasi PKL"}
              </Button>
            </PermissionGate>
          </div>
        </form>
      </Modal>

    </div>
    </PermissionGate>
  );
}
