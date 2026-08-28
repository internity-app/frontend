"use client";
import dynamic from "next/dynamic";

import React, { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import Select from "@/components/ui/Select";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";
import { CheckCircle2, Award, Plus, Layers } from "lucide-react";
import { AxiosError } from "axios";
import { SchoolAssessment, SchoolAssessmentTemplate, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useDefenseAssessmentsQuery } from "@/hooks/queries/useDefenseAssessmentQueries";
import { useSchoolTemplatesQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";

import { DefenseAssessmentsTableComponent } from "./_components/DefenseAssessmentsTableComponent";
const DefenseAssessmentDetailModal = dynamic(() => import("./_components/DefenseAssessmentDetailModal").then(mod => mod.DefenseAssessmentDetailModal), { ssr: false });

export default function SchoolSidangAssessmentsPage() {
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

  const router = useRouter();
  const { hasPermission } = useAuthStore();

  const canRead = hasPermission("sidang-assessments:read");
  const canCreate = hasPermission("sidang-assessments:create");
  const canUpdate = hasPermission("sidang-assessments:update");

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, effectivePeriodId, setPage]);

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<number | null>(null);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, debouncedSearch, effectivePeriodId]);

  const { data: assessmentsQueryResult, isLoading: isLoadingAssessments, error } = useDefenseAssessmentsQuery(queryParams, canRead);
  const { data: templatesQueryResult } = useSchoolTemplatesQuery({ per_page: DEFAULT_PAGE_SIZE }, canRead);

  const assessmentsList: SchoolAssessment[] = assessmentsQueryResult?.data || [];
  const templatesList: SchoolAssessmentTemplate[] = templatesQueryResult?.data || [];

  useEffect(() => {
    if (assessmentsQueryResult?.meta) {
      setPaginationMeta(assessmentsQueryResult.meta);
    }
  }, [assessmentsQueryResult, setPaginationMeta]);

  const totalAssessmentsCount = total || assessmentsList.length;
  const avgScore = assessmentsList.length > 0
    ? (assessmentsList.reduce((acc, a) => acc + (Number(a.total_score) || 0), 0) / assessmentsList.length).toFixed(1)
    : "0.0";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Penilaian Sekolah"
          subtitle="Input nilai komprehensif presentasi, laporan ilmiah, dan hasil tanya jawab sidang PKL oleh penguji sekolah."
          icon={Award}
          action={
            <PermissionGate canAccess={canCreate}>
              <Link href="/dashboard/school/assessments/create">
                <Button variant="solid" className="flex items-center gap-1.5 shrink-0">
                  <Plus size={16} />
                  Input Nilai Sidang Baru
                </Button>
              </Link>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Siswa Diuji" value={totalAssessmentsCount} icon={CheckCircle2} />
          <StatCard title="Rata-rata Nilai Sidang" value={`${avgScore} / 100`} icon={Award} />
          <StatCard title="Rubrik Sidang Terdaftar" value={`${templatesList.length} Rubrik`} icon={Layers} />
        </div>

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
            <SearchInput
              placeholder="Cari nama siswa atau nomor induk..."
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <DefenseAssessmentsTableComponent
            assessments={assessmentsList}
            isLoading={isLoadingAssessments}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            onDetail={(item) => setSelectedAssessmentId(item.id)}
            onEdit={(item) => router.push(`/dashboard/school/assessments/${item.id}/edit`)}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={assessmentsList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoadingAssessments}
          />
        </div>

        {selectedAssessmentId && (
          <DefenseAssessmentDetailModal
            assessmentId={selectedAssessmentId}
            onClose={() => setSelectedAssessmentId(null)}
          />
        )}
      </div>
    </PermissionGate>
  );
}
