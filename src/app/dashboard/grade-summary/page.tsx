"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";

import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import { toast } from "@/lib/toast";
import { Loader2, ClipboardList, Download } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, assessmentService } from "@/services";
import { GradeSummaryTableComponent, GradeSummaryItem } from "./_components/GradeSummaryTableComponent";
import { Major, ClassModel, InternshipPlacement } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { handleAsyncExport } from "@/lib/export";
import { getErrorMessage } from "@/lib/utils";
import { useGradeSummaryQuery } from "@/hooks/queries/useGradeSummaryQueries";

export default function RekapNilaiPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Rekap Nilai Akhir");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("final-scores:read");
  const canExport = hasPermission("final-scores:export");

  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedMajorLabel, setSelectedMajorLabel] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedClassLabel, setSelectedClassLabel] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Pagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  useEffect(() => {
    setPage(1);
  }, [selectedMajorId, selectedClassId, debouncedSearch, setPage]);

  // Async option fetchers for Filter Bar
  const fetchMajorOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await academicService.getMajors({ search: query, per_page });
    const list = res.data?.data || [];
    return list.map((m: Major) => ({
      value: String(m.id),
      label: m.name,
    }));
  }, []);

  const fetchClassOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const params: Record<string, unknown> = { search: query, per_page };
    if (selectedMajorId) params.major_id = selectedMajorId;
    const res = await academicService.getClasses(params);
    const list = res.data?.data || [];
    return list.map((c: ClassModel) => ({
      value: String(c.id),
      label: c.name,
    }));
  }, [selectedMajorId]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (selectedMajorId) p.major_id = selectedMajorId;
    if (selectedClassId) p.class_id = selectedClassId;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, selectedMajorId, selectedClassId, debouncedSearch]);

  // TanStack Query
  const { data: queryResult, isLoading: isCompiling } = useGradeSummaryQuery(queryParams, canRead);

  const rawList = useMemo(() => {
    const d = queryResult?.data;
    return Array.isArray(d) ? d : [];
  }, [queryResult]);

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const compiledRecapState: GradeSummaryItem[] = useMemo(() => {
    const list = Array.isArray(rawList) ? rawList : [];
    return list.map((item) => {
      const p = item as InternshipPlacement & {
        school_score?: number;
        company_score?: number;
        final_score?: number;
        predicate?: string;
      };

      const schoolScore = p.school_score ?? p.school_assessments?.[0]?.total_score ?? null;
      const companyScore = p.company_score ?? p.company_assessments?.[0]?.total_score ?? null;

      let finalScore: number | null = p.final_score ?? null;
      if (finalScore === null) {
        if (schoolScore !== null && companyScore !== null) {
          finalScore = Number(((schoolScore + companyScore) / 2).toFixed(2));
        } else if (schoolScore !== null) {
          finalScore = schoolScore;
        } else if (companyScore !== null) {
          finalScore = companyScore;
        }
      }

      let predicate = p.predicate || "Belum Dinilai";
      if (!p.predicate && finalScore !== null) {
        if (finalScore >= 90) predicate = "Sangat Baik (A)";
        else if (finalScore >= 80) predicate = "Baik (B)";
        else if (finalScore >= 70) predicate = "Cukup (C)";
        else predicate = "Kurang (D)";
      }

      const studentName = p.student?.full_name || "Siswa PKL";

      return {
        id: p.id,
        studentName,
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
  }, [rawList]);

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

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Rekapitulasi Nilai Akhir PKL"
          subtitle="Penyatuan nilai industri dari pembimbing perusahaan dan nilai ujian sidang dari penguji sekolah."
          icon={ClipboardList}
          action={
            <PermissionGate canAccess={canExport}>
              <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                <Button
                  variant="solid"
                  size="md"
                  onClick={() => handleExportAssessmentBackend("excel")}
                  disabled={isCompiling || isExportingFormat !== null}
                  className="flex items-center gap-2 shadow-sm bg-emerald-700 hover:bg-emerald-600 border-none cursor-pointer"
                >
                  {isExportingFormat === "excel" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Ekspor Excel
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => handleExportAssessmentBackend("pdf")}
                  disabled={isCompiling || isExportingFormat !== null}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  {isExportingFormat === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Ekspor PDF
                </Button>
              </div>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-white border border-border rounded-lg p-4 shadow-sm">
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
          <div>
            <Button
              variant="ghost"
              onClick={() => {
                setSearchTerm("");
                setSelectedMajorId("");
                setSelectedMajorLabel("");
                setSelectedClassId("");
                setSelectedClassLabel("");
              }}
              className="w-full text-zinc-600 h-[42px] cursor-pointer"
            >
              Reset Filter
            </Button>
          </div>
        </div>

        {/* Table & Pagination */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <GradeSummaryTableComponent
            grades={compiledRecapState}
            isLoading={isCompiling}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={compiledRecapState.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isCompiling}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
