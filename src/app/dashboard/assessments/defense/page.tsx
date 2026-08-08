"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";
import { CheckCircle2, Award, Plus, Layers } from "lucide-react";
import { SchoolAssessment, AssessmentTemplate } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useDefenseAssessmentsQuery } from "@/hooks/queries/useDefenseAssessmentQueries";
import { useSchoolTemplatesQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";

import { DefenseAssessmentsTableComponent } from "./_components/DefenseAssessmentsTableComponent";
import { DefenseAssessmentDetailModal } from "./_components/DefenseAssessmentDetailModal";

export default function SchoolSidangAssessmentsPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Penilaian Sidang PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("sidang-assessments:read");
  const canCreate = hasPermission("sidang-assessments:create");
  const canUpdate = hasPermission("sidang-assessments:update");

  // Search & Pagination Hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, setPage]);

  // Selected assessment for score detail modal
  const [selectedAssessment, setSelectedAssessment] = useState<SchoolAssessment | null>(null);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, debouncedSearch]);

  const { data: assessmentsQueryResult, isLoading: isLoadingAssessments } = useDefenseAssessmentsQuery(queryParams, canRead);
  const { data: templatesQueryResult } = useSchoolTemplatesQuery({ per_page: 100 }, canRead);

  const assessmentsList: SchoolAssessment[] = assessmentsQueryResult?.data || [];
  const templatesList: AssessmentTemplate[] = templatesQueryResult?.data || [];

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
        {/* Page Header */}
        <PageHeader
          title="Penilaian Sidang & Ujian Laporan PKL"
          subtitle="Input nilai komprehensif presentasi, laporan ilmiah, dan hasil tanya jawab sidang PKL oleh penguji sekolah."
          icon={Award}
          action={
            <PermissionGate canAccess={canCreate}>
              <Link href="/dashboard/assessments/defense/create">
                <Button variant="solid" className="flex items-center gap-1.5 shrink-0">
                  <Plus size={16} />
                  Input Nilai Sidang Baru
                </Button>
              </Link>
            </PermissionGate>
          }
        />

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Siswa Diuji" value={totalAssessmentsCount} icon={CheckCircle2} />
          <StatCard title="Rata-rata Nilai Sidang" value={`${avgScore} / 100`} icon={Award} />
          <StatCard title="Rubrik Sidang Terdaftar" value={`${templatesList.length} Rubrik`} icon={Layers} />
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput
              placeholder="Cari nama siswa atau nomor induk..."
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <DefenseAssessmentsTableComponent
            assessments={assessmentsList}
            isLoading={isLoadingAssessments}
            canUpdate={canUpdate}
            onDetail={(item) => setSelectedAssessment(item)}
            onEdit={(item) => router.push(`/dashboard/assessments/defense/${item.id}/edit`)}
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

        {/* Score Detail Modal */}
        {selectedAssessment && (
          <DefenseAssessmentDetailModal
            assessment={selectedAssessment}
            onClose={() => setSelectedAssessment(null)}
          />
        )}
      </div>
    </PermissionGate>
  );
}
