"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import { toast } from "@/lib/toast";
import Badge from "@/components/ui/Badge";
import { placementService, assessmentService } from "@/services";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { Award, CheckCircle2, User, AlertTriangle, BookOpen } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { DefenseScoreModal } from "./_components/DefenseScoreModal";
import { InternshipPlacement, AssessmentTemplate } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { useDebounce, usePagination } from "@/hooks";
import { getErrorMessage } from "@/lib/utils";

export default function SchoolSidangAssessmentsPage() {
  const { user, isLoading: authLoading, hasRole, hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Penilaian Sidang PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Search State with Debounce
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  // Scoring Modal State
  const [selectedPlacement, setSelectedPlacement] = useState<InternshipPlacement | null>(null);
  const [scoresMap, setScoresMap] = useState<Record<number, number>>({});

  // Check Permissions
  const canRead = hasPermission("sidang-assessments:read");
  const canCreate = hasPermission("sidang-assessments:create");
  const canUpdate = hasPermission("sidang-assessments:update");
  const canDelete = hasPermission("sidang-assessments:delete");

  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [placementsList, setPlacementsList] = useState<InternshipPlacement[]>([]);
  const [paginationMeta, setPaginationMetaState] = useState({ current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [schoolAssessmentsList, setSchoolAssessmentsList] = useState<Record<string, unknown>[]>([]);
  
  const [templateDetail, setTemplateDetail] = useState<AssessmentTemplate | null>(null);
  const [isLoadingTemplateDetail, setIsLoadingTemplateDetail] = useState(false);

  const [isSubmitPending, setIsSubmitPending] = useState(false);
  const isSubmitPendingRef = useRef(false);

  // 1. Fetch active placements
  const fetchPlacements = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = {
        page: page,
        per_page: perPage,
        status: "Active"
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const res = await placementService.getPlacements(params);
      setPlacementsList(res.data?.data || []);
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: (res.data?.data || []).length, per_page: perPage };
      setPaginationMetaState(meta);
      setPaginationMeta(meta);
    } catch (err) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  const filteredPlacementsList = placementsList;

  useEffect(() => {
    fetchPlacements();
  }, [page, perPage, debouncedSearch, authLoading, canRead]);

  // 2. Fetch completed school assessments history
  const fetchAssessments = async () => {
    if (authLoading || !canRead) return;
    try {
      const res = await assessmentService.getSchoolAssessments();
      setSchoolAssessmentsList(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Gagal mengambil daftar penilaian sidang:", err);
      setSchoolAssessmentsList([]);
    }
  };

  useEffect(() => {
    fetchAssessments();
  }, [authLoading, canRead]);

  // 3. Template Detail query for selected placement
  const templateId = selectedPlacement?.school_assessment_template?.id || selectedPlacement?.school_assessment_template_id;

  useEffect(() => {
    if (!selectedPlacement || !templateId) {
      setTemplateDetail(null);
      return;
    }

    let isMounted = true;
    const fetchTemplateDetail = async () => {
      try {
        setIsLoadingTemplateDetail(true);
        const res = await assessmentService.getSchoolTemplateById(templateId);
        if (isMounted) {
          setTemplateDetail(res.data?.data || res.data || null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsLoadingTemplateDetail(false);
      }
    };

    fetchTemplateDetail();
    return () => { isMounted = false; };
  }, [selectedPlacement, templateId]);

  const [isLoadingScores, setIsLoadingScores] = useState(false);

  const handleOpenScoringModal = async (placement: InternshipPlacement, existingAssessment?: Record<string, unknown>) => {
    setSelectedPlacement(placement);
    setScoresMap({});
    
    if (existingAssessment) {
      setIsLoadingScores(true);
      try {
        const res = await assessmentService.getSchoolAssessmentById(existingAssessment.id as string | number);
        const detail = res.data?.data || res.data;
        if (detail && detail.scores) {
          const initialMap: Record<number, number> = {};
          detail.scores.forEach((s: Record<string, unknown>) => {
            const itemId = (s.school_assessment_template_item_id as number) ?? (s.template_item_id as number);
            if (itemId) initialMap[itemId] = Number(s.score);
          });
          setScoresMap(initialMap);
        }
      } catch (err) {
        console.error("Gagal memuat detail nilai:", err);
      } finally {
        setIsLoadingScores(false);
      }
    }
  };

  const handleScoreChange = (itemId: number, value: string) => {
    const num = Math.min(100, Math.max(0, Number(value) || 0));
    setScoresMap(prev => ({ ...prev, [itemId]: num }));
  };

  const handleSubmitScore = async (payload: {
    internship_placement_id: number;
    school_assessment_template_id: number;
    scores: { template_item_id: number; score: number }[];
  }) => {
    if (isSubmitPendingRef.current || !selectedPlacement) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    try {
      await assessmentService.createSchoolAssessment(payload);
      toast.success(`Nilai ujian sidang untuk ${selectedPlacement.student?.full_name} berhasil disimpan!`);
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
      <PageHeader
        title="Penilaian Ujian Sidang PKL (Sekolah)"
        subtitle="Input skor ujian sidang presentasi & laporan PKL siswa oleh penguji/guru sekolah."
        icon={BookOpen}
      />

      {/* Metrik Statistik StatCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Siswa PKL"
          value={filteredPlacementsList.length}
          icon={User}
        />
        <StatCard
          title="Telah Dinilai Sidang"
          value={filteredPlacementsList.filter((p: InternshipPlacement) => schoolAssessmentsList.some((a: Record<string, unknown>) => a.internship_placement_id === p.id)).length}
          icon={CheckCircle2}
        />
        <StatCard
          title="Belum Ujian Sidang"
          value={filteredPlacementsList.filter((p: InternshipPlacement) => !schoolAssessmentsList.some((a: Record<string, unknown>) => a.internship_placement_id === p.id)).length}
          icon={AlertTriangle}
        />
      </div>

      {/* Card Filter & Search */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="w-full md:w-80">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nama siswa atau NIS..."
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
            ) : filteredPlacementsList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Belum ada siswa penempatan aktif.
                </TableCell>
              </TableRow>
            ) : (
              filteredPlacementsList.map((p: InternshipPlacement) => {
                const existingAssessment = schoolAssessmentsList.find((a: Record<string, unknown>) => a.internship_placement_id === p.id);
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
                          <span className="block text-xs font-mono font-normal text-zinc-500">
                            NIS: {p.student?.student_number || "-"}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-700 font-medium">
                      {p.student?.class?.major?.name || p.student?.major?.name || p.school_assessment_template?.major?.name || p.assessment_template?.major?.name || "Program Keahlian"}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-zinc-800">
                      {templateName}
                    </TableCell>
                    <TableCell className="text-xs">
                      {isEvaluated ? (
                        <Badge variant="success"><CheckCircle2 size={12} /> Sudah Dinilai (Skor: {String(existingAssessment?.total_score || "-")})</Badge>
                      ) : (
                        <Badge variant="neutral">Belum Dinilai</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex justify-end">
                        {isEvaluated ? (
                          <PermissionGate canAccess={canUpdate}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenScoringModal(p, existingAssessment)}
                              className="flex items-center gap-1.5 cursor-pointer"
                            >
                              <Award size={14} />
                              Sunting Nilai
                            </Button>
                          </PermissionGate>
                        ) : (
                          <PermissionGate canAccess={canCreate}>
                            <Button
                              variant="solid"
                              size="sm"
                              onClick={() => handleOpenScoringModal(p)}
                              className="flex items-center gap-1.5 cursor-pointer"
                            >
                              <Award size={14} />
                              Beri Nilai Sidang
                            </Button>
                          </PermissionGate>
                        )}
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
          dataCount={filteredPlacementsList.length}
          onPageChange={(p) => setPage(p)}
          onPerPageChange={setPerPage}
          isLoading={isLoadingPlacements}
        />
      </div>

      <DefenseScoreModal
        isOpen={Boolean(selectedPlacement)}
        onClose={() => setSelectedPlacement(null)}
        onSubmit={handleSubmitScore}
        selectedPlacement={selectedPlacement}
        templateDetail={templateDetail}
        isLoadingTemplateDetail={isLoadingTemplateDetail}
        isLoadingScores={isLoadingScores}
        scoresMap={scoresMap}
        setScoresMap={setScoresMap}
        isSubmitPending={isSubmitPending}
        canCreate={canCreate}
        canUpdate={canUpdate}
      />

    </div>
    </PermissionGate>
  );
}
