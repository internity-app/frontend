"use client";
import dynamic from "next/dynamic";

import React, { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import Select from "@/components/ui/Select";
import Link from "next/link";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { CheckCircle2, Award, Plus, Layers } from "lucide-react";
import { CompanyAssessmentTemplate, CompanyAssessment, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useCompanyAssessmentsQuery } from "@/hooks/queries/useCompanyAssessmentQueries";
import { useCompanyTemplatesQuery } from "@/hooks/queries/useCompanyAssessmentTemplateQueries";

import { CompanyAssessmentsTableComponent } from "./_components/CompanyAssessmentsTableComponent";
const CompanyAssessmentDetailModal = dynamic(() => import("./_components/CompanyAssessmentDetailModal").then(mod => mod.CompanyAssessmentDetailModal), { ssr: false });

export default function CompanyAssessmentsPage() {
  const { hasPermission, hasRoleType } = useAuthStore();

  const canRead = hasPermission("industry-assessments:read");
  const canCreate = hasPermission("industry-assessments:create");

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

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

  const { data: queryResult, isLoading: isLoadingAssessments, error } = useCompanyAssessmentsQuery(queryParams, canRead);
  const { data: templatesQueryResult, isLoading: isLoadingTemplates } = useCompanyTemplatesQuery({ page: 1, per_page: 50 }, canRead);

  const assessmentsList: CompanyAssessment[] = queryResult?.data || [];
  const templatesList: CompanyAssessmentTemplate[] = templatesQueryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const totalAssessments = total ?? assessmentsList.length;
  const avgScore = assessmentsList.length > 0
    ? (assessmentsList.reduce((acc, curr) => acc + (Number(curr.total_score) || 0), 0) / assessmentsList.length).toFixed(1)
    : "0";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Penilaian Siswa PKL (Industri)"
          subtitle="Daftar riwayat evaluasi kinerja, disiplin, dan keahlian teknis siswa PKL yang telah dinilai."
          icon={Award}
          action={
            <PermissionGate canAccess={canCreate}>
              <Link href="/dashboard/company/assessments/create">
                <Button variant="solid" className="flex items-center gap-1.5 shrink-0">
                  <Plus size={16} /> Beri Nilai Siswa Baru
                </Button>
              </Link>
            </PermissionGate>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Penilaian Selesai"
            value={totalAssessments}
            icon={CheckCircle2}
          />
          <StatCard
            title="Rata-Rata Skor Industri"
            value={avgScore}
            icon={Award}
          />
          <StatCard
            title="Template Rubrik Aktif"
            value={templatesList.length}
            icon={Layers}
          />
        </div>

        {!isLoadingTemplates && templatesList.length === 0 && !hasRoleType("school") && (
          <div className="p-4 rounded-lg bg-amber/10 border border-amber/20 flex items-start gap-3 text-amber">
            <Award size={20} className="text-amber shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-sm text-navy">
                Perusahaan Anda Belum Mengatur Standar Template Penilaian
              </p>
              <p className="leading-relaxed">
                Minta Pembimbing/Admin untuk menambahkan minimal 1 Template Penilaian di menu{" "}
                <strong>Template Penilaian Industri</strong> agar dapat menginput nilai siswa.
              </p>
            </div>
          </div>
        )}

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm flex flex-col md:flex-row gap-4">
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
          <div className="w-full">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa atau NIS..."
            />
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <CompanyAssessmentsTableComponent
            assessments={assessmentsList}
            isLoading={isLoadingAssessments}
            error={error as AxiosError<ApiErrorResponse> | null}
            onDetail={(item) => setSelectedAssessmentId(item.id)}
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
          <CompanyAssessmentDetailModal
            assessmentId={selectedAssessmentId}
            onClose={() => setSelectedAssessmentId(null)}
          />
        )}
      </div>
    </PermissionGate>
  );
}
