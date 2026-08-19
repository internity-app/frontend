"use client";
import dynamic from "next/dynamic";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { CheckCircle2, Award, Plus, Layers } from "lucide-react";
import { CompanyAssessmentTemplate, CompanyAssessment, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useCompanyAssessmentsQuery } from "@/hooks/queries/useCompanyAssessmentQueries";
import { useCompanyTemplatesQuery } from "@/hooks/queries/useCompanyAssessmentTemplateQueries";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { academicService } from "@/services";

import { CompanyAssessmentsTableComponent } from "./_components/CompanyAssessmentsTableComponent";
const CompanyAssessmentDetailModal = dynamic(() => import("./_components/CompanyAssessmentDetailModal").then(mod => mod.CompanyAssessmentDetailModal), { ssr: false });

export default function CompanyAssessmentsPage() {
  const { hasPermission, hasRoleType } = useAuthStore();

  const canRead = hasPermission("industry-assessments:read");
  const canCreate = hasPermission("industry-assessments:create");

  // Search & Pagination Hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterPeriodLabel, setFilterPeriodLabel] = useState("");

  const { data: periodsData } = useInternshipPeriodsQuery();
  const activePeriod = periodsData?.data?.find((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => p.is_active && p.academic_year?.is_active);
  const effectiveFilterPeriod = filterPeriod || (activePeriod ? String(activePeriod.id) : "");
  const effectiveFilterPeriodLabel = filterPeriodLabel || (activePeriod ? activePeriod.name : "");

  const fetchPeriodOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await academicService.getInternshipPeriods({ search: query, per_page, active_academic_year: 1 });
    const list = res.data?.data || [];
    return list.map((p: { id: number; name: string; academic_year?: { name: string } }) => ({
      value: String(p.id),
      label: p.name,
    }));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, effectiveFilterPeriod, setPage]);

  // Selected assessment for score detail modal
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<number | null>(null);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    return p;
  }, [page, perPage, debouncedSearch, effectiveFilterPeriod]);

  const { data: queryResult, isLoading: isLoadingAssessments, error } = useCompanyAssessmentsQuery(queryParams, canRead);
  const { data: templatesQueryResult, isLoading: isLoadingTemplates } = useCompanyTemplatesQuery({ page: 1, per_page: 50 }, canRead);

  const assessmentsList: CompanyAssessment[] = queryResult?.data || [];
  const templatesList: CompanyAssessmentTemplate[] = templatesQueryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  // Compute stats
  const totalAssessments = total ?? assessmentsList.length;
  const avgScore = assessmentsList.length > 0
    ? (assessmentsList.reduce((acc, curr) => acc + (Number(curr.total_score) || 0), 0) / assessmentsList.length).toFixed(1)
    : "0";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Header Halaman */}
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

        {/* Metrik Statistik StatCard */}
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

        {/* Banner Jika Belum Ada Template Rubrik */}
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

        {/* Card Filter & Search */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm flex flex-col md:flex-row gap-4">
          <div className="w-full md:w-64">
            <AsyncSelect
              placeholder="Periode PKL Aktif"
              value={effectiveFilterPeriod}
              initialLabel={effectiveFilterPeriodLabel}
              onChange={(val, opt) => {
                setFilterPeriod(val as string);
                setFilterPeriodLabel(opt?.label || "");
              }}
              fetchOptions={fetchPeriodOptions}
            />
          </div>
          <div className="w-full md:w-80">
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

        {/* Rincian Skor Detail Modal */}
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
