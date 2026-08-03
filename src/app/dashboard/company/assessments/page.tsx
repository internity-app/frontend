"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import { toast } from "@/lib/toast";
import { placementService, assessmentService } from "@/services";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import { CheckCircle2, AlertTriangle, Award, User } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { CompanyScoreModal } from "./_components/CompanyScoreModal";
import { InternshipPlacement, AssessmentTemplate, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";
import { getErrorMessage } from "@/lib/utils";

export default function CompanyAssessmentsPage() {
  const { user, isLoading: authLoading, hasRole, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Penilaian Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Queries
  const canRead = hasPermission("industry-assessments:read");
  const canCreate = hasPermission("industry-assessments:create");
  const canUpdate = hasPermission("industry-assessments:update");

  // Search & Filter State using custom usePagination hook
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage } = usePagination();

  // Scoring Modal State using custom useModalState hook
  const { isOpen: isModalOpen, selectedData: selectedPlacement, setSelectedData: setSelectedPlacement, openEdit: openScoringModal, closeModal } = useModalState<InternshipPlacement>();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});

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
      setPaginationMeta(meta);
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

  const handleSubmitScore = async (payload: {
    internship_placement_id: number;
    company_assessment_template_id: number;
    scores: { template_item_id: number; score: number }[];
  }) => {
    if (isSubmitPendingRef.current || !selectedPlacement) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    try {
      await assessmentService.createCompanyAssessment(payload);
      toast.success(`Nilai evaluasi PKL untuk ${selectedPlacement.student?.full_name} berhasil disimpan!`);
      setSelectedPlacement(null);
      fetchAssessments();
      fetchPlacements();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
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
                          <span className="block text-xs font-mono font-normal text-zinc-500">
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
          onPerPageChange={setPerPage}
          isLoading={isLoadingPlacements}
        />
      </div>

      <CompanyScoreModal
        isOpen={Boolean(selectedPlacement)}
        onClose={() => setSelectedPlacement(null)}
        onSubmit={handleSubmitScore}
        selectedPlacement={selectedPlacement}
        selectedTemplateId={selectedTemplateId}
        setSelectedTemplateId={setSelectedTemplateId}
        selectedTemplate={selectedTemplate}
        templatesList={templatesList}
        setTemplatesList={setTemplatesList}
        scoresMap={scoresMap}
        setScoresMap={setScoresMap}
        fetchTemplateOptions={fetchTemplateOptions}
        isSubmitPending={isSubmitPending}
        canCreate={canCreate}
        canUpdate={canUpdate}
      />

    </div>
    </PermissionGate>
  );
}
