"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SearchInput from "@/components/ui/SearchInput";
import Modal from "@/components/ui/Modal";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import { toast } from "@/lib/toast";
import Badge from "@/components/ui/Badge";
import { placementService, assessmentService } from "@/services";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { 
  Award, 
  Search, 
  CheckCircle2, 
  Lock, 
  User, 
  Save, 
  FileText, 
  BookOpen, 
  AlertCircle,
  AlertTriangle,
  ShieldAlert
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { InternshipPlacement, AssessmentTemplate, AssessmentTemplateItem } from "@/types";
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
  const canRead = hasRole("Super Admin") || hasPermission("sidang-assessments:read");
  const canCreate = hasRole("Super Admin") || hasPermission("sidang-assessments:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("sidang-assessments:update");
  const canDelete = hasRole("Super Admin") || hasPermission("sidang-assessments:delete");

  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPaginationMeta, goToPage: setPage } = usePagination();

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

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitPendingRef.current || !selectedPlacement || !templateId) {
      toast.info("Placement siswa tidak memiliki Template Penilaian Sidang yang valid.");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    const rawItems = templateDetail?.items || (templateDetail as unknown as Record<string, unknown>)?.template_items || [];
    const items = (Array.isArray(rawItems) ? rawItems : []) as AssessmentTemplateItem[];
    if (items.length === 0) {
      toast.info("Template sidang belum memiliki kriteria aspek.");
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
      return;
    }

    for (const item of items) {
      if (scoresMap[item.id as number] === undefined || scoresMap[item.id as number] === null) {
        const aspectName = item.aspect || item.component_name || (item as unknown as Record<string, unknown>).name || `Aspek #${item.id}`;
        toast.info(`Skor untuk aspek '${aspectName}' wajib diisi.`);
        isSubmitPendingRef.current = false;
        setIsSubmitPending(false);
        return;
      }
    }

    const payload = {
      internship_placement_id: selectedPlacement.id,
      school_assessment_template_id: Number(templateId),
      scores: items.map((i: AssessmentTemplateItem) => ({
        template_item_id: i.id,
        score: Number(scoresMap[i.id as number]) || 0
      }))
    };

    try {
      await assessmentService.createSchoolAssessment(payload);
      toast.success(`Nilai ujian sidang untuk ${selectedPlacement.student?.full_name} berhasil disimpan!`);
      setSelectedPlacement(null);
      fetchAssessments();
      fetchPlacements();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan nilai sidang.");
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
                          <span className="block text-[11px] font-mono font-normal text-zinc-500">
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
          isLoading={isLoadingPlacements}
        />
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
              Program Keahlian: {selectedPlacement?.student?.class?.major?.name || selectedPlacement?.student?.major?.name || templateDetail?.major?.name || "-"}
            </span>
          </div>

          {isLoadingTemplateDetail || isLoadingScores ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              Memuat item kriteria sidang dan nilai...
            </div>
          ) : (templateDetail?.items || (templateDetail as unknown as Record<string, unknown>)?.template_items) ? (
            (() => {
              const rawList = templateDetail?.items || (templateDetail as unknown as Record<string, unknown>)?.template_items || [];
              const itemsList = (Array.isArray(rawList) ? rawList : []) as AssessmentTemplateItem[];
              return (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                    <span className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                      Kriteria Aspek Sidang ({itemsList.length} Aspek)
                    </span>
                    <span className="text-xs font-semibold text-zinc-500">Rentang Skor: 0 - 100</span>
                  </div>

                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {itemsList.map((item: AssessmentTemplateItem, idx: number) => (
                      <div key={item.id} className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                            <span className="text-blue-600">#{idx + 1}</span> {String(item.component_name || item.aspect || (item as unknown as Record<string, unknown>).name || `Aspek #${item.id}`)}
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
              );
            })()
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
              disabled={isSubmitPending}
            >
              Batal
            </Button>
            <PermissionGate canAccess={canCreate || canUpdate}>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                disabled={isSubmitPending || !templateDetail}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} />
                {isSubmitPending ? "Menyimpan..." : "Simpan Nilai Sidang"}
              </Button>
            </PermissionGate>
          </div>
        </form>
      </Modal>

    </div>
    </PermissionGate>
  );
}
