"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import { toast } from "@/lib/toast";
import { 
  Loader2, 
  ClipboardList, 
  Download,
  RefreshCw
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, assessmentService, placementService } from "@/services";
import { GradeSummaryTableComponent, GradeSummaryItem } from "./_components/GradeSummaryTableComponent";
import { Major, ClassModel, InternshipPlacement, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { handleAsyncExport } from "@/lib/export";
import { getErrorMessage } from "@/lib/utils";

export default function RekapNilaiPage() {
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Rekap Nilai Akhir");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("final-scores:read");
  const canExport = isSuperAdmin || hasPermission("final-scores:export");

  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedMajorLabel, setSelectedMajorLabel] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedClassLabel, setSelectedClassLabel] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Async option fetchers for Filter Bar
  const fetchMajorOptions = useCallback(async (query: string) => {
    const res = await academicService.getMajors({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((m: Major) => ({
      value: String(m.id),
      label: m.name
    }));
  }, []);

  const fetchClassOptions = useCallback(async (query: string) => {
    const params: Record<string, unknown> = { search: query, per_page: 10 };
    if (selectedMajorId) params.major_id = selectedMajorId;
    const res = await academicService.getClasses(params);
    const list = res.data?.data || [];
    return list.map((c: ClassModel) => ({
      value: String(c.id),
      label: c.name
    }));
  }, [selectedMajorId]);

  // Custom hook usePagination
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage } = usePagination();

  const [majorsList, setMajorsList] = useState<Major[]>([]);
  const [isLoadingMajors, setIsLoadingMajors] = useState(true);

  const [classesRes, setClassesRes] = useState<ClassModel[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);

  const [compiledRecapState, setCompiledRecapState] = useState<GradeSummaryItem[]>([]);
  const [paginationMetaState, setPaginationMetaState] = useState<PaginatedMeta>({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: DEFAULT_PAGE_SIZE,
    from: 0,
    to: 0,
  });
  const [isCompiling, setIsCompiling] = useState(true);

  // Reset to page 1 on filter change
  useEffect(() => {
    goToPage(1);
  }, [selectedMajorId, selectedClassId, debouncedSearch]);

  // Fetch summary data with pagination
  useEffect(() => {
    if (authLoading || !canRead) return;
    let isMounted = true;

    const fetchSummary = async () => {
      try {
        setIsCompiling(true);
        const params: Record<string, unknown> = {
          page: currentPage,
          per_page: perPage,
        };
        if (selectedMajorId) params.major_id = selectedMajorId;
        if (selectedClassId) params.class_id = selectedClassId;
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

        const res = await placementService.getPlacements(params);
        if (!isMounted) return;

        const list: InternshipPlacement[] = res.data?.data || [];
        const meta = res.data?.meta || {
          current_page: currentPage,
          last_page: 1,
          total: list.length,
          per_page: perPage,
          from: 1,
          to: list.length,
        };

        const mappedList: GradeSummaryItem[] = list.map((p) => {
          const schoolScore = p.school_assessments?.[0]?.total_score ?? null;
          const companyScore = p.company_assessments?.[0]?.total_score ?? null;
          let finalScore: number | null = null;
          if (schoolScore !== null && companyScore !== null) {
            finalScore = Number(((schoolScore + companyScore) / 2).toFixed(2));
          } else if (schoolScore !== null) {
            finalScore = schoolScore;
          } else if (companyScore !== null) {
            finalScore = companyScore;
          }
          let predicate = "Belum Dinilai";
          if (finalScore !== null) {
            if (finalScore >= 90) predicate = "Sangat Baik (A)";
            else if (finalScore >= 80) predicate = "Baik (B)";
            else if (finalScore >= 70) predicate = "Cukup (C)";
            else predicate = "Kurang (D)";
          }

          return {
            id: p.id,
            studentName: p.student?.full_name || `Siswa #${p.student_id}`,
            studentNumber: p.student?.student_number || "-",
            className: p.student?.class?.name || "-",
            majorName: p.student?.class?.major?.name || "-",
            majorId: String(p.student?.class?.major?.id || ""),
            classId: String(p.student?.class?.id || ""),
            companyName: p.company?.name || "-",
            schoolScore,
            companyScore,
            finalScore,
            predicate,
            status: p.status,
          };
        });

        setCompiledRecapState(mappedList);
        setPaginationMetaState(meta);
        setPaginationMeta(meta);
      } catch (err) {
        console.error("Gagal memuat rekap nilai:", err);
        toast.error(getErrorMessage(err));
      } finally {
        if (isMounted) setIsCompiling(false);
      }
    };
    fetchSummary();

    const fetchMetadata = async () => {
      try {
        setIsLoadingMajors(true);
        setIsLoadingClasses(true);
        const [majorsRes, classesResData] = await Promise.all([
          academicService.getMajors({ per_page: DEFAULT_PAGE_SIZE }),
          academicService.getClasses({ per_page: DEFAULT_PAGE_SIZE }),
        ]);

        if (!isMounted) return;
        setMajorsList(majorsRes.data?.data || []);
        setClassesRes(classesResData.data?.data || []);
      } catch (err) {
        console.error("Gagal memuat metadata jurusan/kelas:", err);
      } finally {
        if (isMounted) {
          setIsLoadingMajors(false);
          setIsLoadingClasses(false);
        }
      }
    };
    fetchMetadata();

    return () => { isMounted = false; };
  }, [currentPage, perPage, selectedMajorId, selectedClassId, debouncedSearch, authLoading, canRead]);

  const filteredClasses = useMemo(() => {
    if (!selectedMajorId) return classesRes;
    return classesRes.filter((c: ClassModel) => {
      const majId = c.major_id || c.major?.id;
      return String(majId) === String(selectedMajorId);
    });
  }, [selectedMajorId, classesRes]);

  const [isExportingFormat, setIsExportingFormat] = useState<string | null>(null);

  const handleExportAssessmentBackend = async (format: "excel" | "pdf") => {
    try {
      setIsExportingFormat(format);
      toast.info(`Proses ekspor ${format.toUpperCase()} dimulai di latar belakang...`);

      const params: Record<string, unknown> = { format };
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedClassId) params.class_id = selectedClassId;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      await handleAsyncExport({
        triggerExport: () => assessmentService.exportAssessmentsReport(params),
        successMessage: `Berkas rekap nilai (${format.toUpperCase()}) berhasil diunduh.`,
      });
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsExportingFormat(null);
    }
  };

  const isLoadingData = isCompiling || isLoadingMajors || isLoadingClasses;

  return (
    <PermissionGate canAccess={canRead}>
    <div className="w-full space-y-6">
      <PageHeader
        title="Rekapitulasi Nilai Akhir PKL"
        subtitle="Penyatuan nilai industri dari pembimbing perusahaan dan nilai ujian sidang dari penguji sekolah."
        icon={ClipboardList}
        action={
          canExport ? (
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
              <Button
                variant="solid"
                size="md"
                onClick={() => handleExportAssessmentBackend("excel")}
                disabled={isLoadingData || isExportingFormat !== null}
                className="flex items-center gap-2 shadow-sm bg-emerald-700 hover:bg-emerald-600 border-none"
              >
                {isExportingFormat === "excel" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                Ekspor Excel
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => handleExportAssessmentBackend("pdf")}
                disabled={isLoadingData || isExportingFormat !== null}
                className="flex items-center gap-2"
              >
                {isExportingFormat === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                Ekspor PDF
              </Button>
            </div>
          ) : null
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div>
          <SearchInput
            placeholder="Cari siswa, NIS, perusahaan..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
        <div>
          <AsyncSelect
            placeholder="Semua Jurusan"
            value={selectedMajorId}
            initialLabel={selectedMajorLabel}
            onChange={(val, opt) => {
              setSelectedMajorId(val);
              setSelectedMajorLabel(opt?.label || "");
              setSelectedClassId("");
              setSelectedClassLabel("");
            }}
            fetchOptions={fetchMajorOptions}
          />
        </div>
        <div>
          <AsyncSelect
            placeholder="Semua Kelas"
            value={selectedClassId}
            initialLabel={selectedClassLabel}
            onChange={(val, opt) => {
              setSelectedClassId(val);
              setSelectedClassLabel(opt?.label || "");
            }}
            fetchOptions={fetchClassOptions}
          />
        </div>
        <div className="flex items-center justify-end px-2 text-sm text-zinc-500 font-medium">
          Total: <strong className="text-zinc-900 ml-1">{paginationMetaState.total} Siswa</strong>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-zinc-200 shadow-sm overflow-hidden relative">
        {isCompiling && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}
        <div className="overflow-x-auto">
          <GradeSummaryTableComponent grades={compiledRecapState} />
        </div>

        <TablePagination
          current_page={currentPage}
          last_page={paginationMetaState.last_page}
          total={paginationMetaState.total}
          per_page={perPage}
          dataCount={compiledRecapState.length}
          onPageChange={goToPage}
          onPerPageChange={setPerPage}
          isLoading={isLoadingData}
        />
      </div>
    </div>
    </PermissionGate>
  );
}
