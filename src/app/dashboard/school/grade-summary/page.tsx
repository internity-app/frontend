"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useAuthStore } from "@/stores/useAuthStore";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";

import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import { Loader2, ClipboardList, Download } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { GradeSummaryTableComponent } from "./_components/GradeSummaryTableComponent";
import { Major, ClassModel, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";

import { useGradeSummaryQuery } from "@/hooks/queries/useGradeSummaryQueries";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useExportAssessmentsReportMutation } from "@/hooks/mutations/useDefenseAssessmentMutations";
import Select from "@/components/ui/Select";

export default function RekapNilaiPage() {
  const { hasPermission } = useAuthStore();

  const canRead = hasPermission("final-scores:read");
  const canExport = hasPermission("final-scores:export");

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({
    academic_year_id: effectiveYearId || undefined,
    per_page: 50,
  });

  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const handleYearChange = (newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedMajorLabel, setSelectedMajorLabel] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedClassLabel, setSelectedClassLabel] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [statusFilter, setStatusFilter] = useState("Completed");

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  useEffect(() => {
    setPage(1);
  }, [selectedMajorId, selectedClassId, debouncedSearch, effectivePeriodId, setPage]);

  const { data: majorsData } = useMajorsQuery({ per_page: 20 });
  const majors = useMemo(() => majorsData?.data || [], [majorsData?.data]);

  const { data: classesData } = useClassesQuery(
    selectedMajorId ? { major_id: selectedMajorId, per_page: 20 } : { per_page: 20 }
  );
  const classes = useMemo(() => classesData?.data || [], [classesData?.data]);

  const fetchMajorOptions = useCallback(async ({ search: query }: { search: string }) => {
    const filtered = query
      ? majors.filter((m: Major) => m.name.toLowerCase().includes(query.toLowerCase()))
      : majors;
    return filtered.map((m: Major) => ({
      value: String(m.id),
      label: m.name,
    }));
  }, [majors]);

  const fetchClassOptions = useCallback(async ({ search: query }: { search: string }) => {
    const filtered = query
      ? classes.filter((c: ClassModel) => c.name.toLowerCase().includes(query.toLowerCase()))
      : classes;
    return filtered.map((c: ClassModel) => ({
      value: String(c.id),
      label: c.name,
    }));
  }, [classes]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (selectedMajorId) p.major_id = selectedMajorId;
    if (selectedClassId) p.class_id = selectedClassId;
    if (statusFilter) p.status = statusFilter;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, selectedMajorId, selectedClassId, statusFilter, debouncedSearch, effectivePeriodId]);

  const { data: queryResult, isLoading: isCompiling, error } = useGradeSummaryQuery(queryParams);

  const placements = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const [isExportingFormat, setIsExportingFormat] = useState<string | null>(null);
  const exportMutation = useExportAssessmentsReportMutation();

  const handleExportAssessmentBackend = async (format: "excel" | "pdf") => {
    try {
      setIsExportingFormat(format);

      const params: QueryParams = {};
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedClassId) params.class_id = selectedClassId;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (effectivePeriodId) params.internship_period_id = effectivePeriodId;

      await exportMutation.mutateAsync({ params, format });
    } catch (err: unknown) {
      console.error(err);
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
                  disabled={isCompiling || isExportingFormat !== null || exportMutation.isPending}
                  className="flex items-center gap-2 shadow-sm bg-success hover:bg-success/90 border-none cursor-pointer"
                >
                  {isExportingFormat === "excel" || (exportMutation.isPending && isExportingFormat === "excel") ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Ekspor Excel
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => handleExportAssessmentBackend("pdf")}
                  disabled={isCompiling || isExportingFormat !== null || exportMutation.isPending}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  {isExportingFormat === "pdf" || (exportMutation.isPending && isExportingFormat === "pdf") ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Ekspor PDF
                </Button>
              </div>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4 bg-white border border-border rounded-lg p-4 shadow-sm">
          <div className="w-full">
            <Select
              value={effectiveYearId}
              onChange={(e) => handleYearChange(e.target.value)}
              options={yearOptions}
              disabled={isLoadingYears}
            />
          </div>
          <div className="w-full">
            <Select
              value={effectivePeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              options={periodOptions}
              disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 bg-white border border-border rounded-lg p-4 shadow-sm">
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
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Active", label: "Aktif" },
                { value: "Completed", label: "Telah Diarsipkan (Completed)" },
              ]}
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
                setStatusFilter("");
              }}
              className="w-full text-text-muted h-10.5 cursor-pointer"
            >
              Reset Filter
            </Button>
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <GradeSummaryTableComponent
            placements={placements}
            isLoading={isCompiling}
            page={page}
            perPage={perPage}
            error={error as AxiosError<ApiErrorResponse> | null}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={placements.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isCompiling}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
