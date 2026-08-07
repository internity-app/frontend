"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { CheckCircle2, Award, Plus, Layers } from "lucide-react";
import { AssessmentTemplate, CompanyAssessment } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useCompanyAssessmentsQuery, useCompanyTemplatesQuery } from "@/hooks/queries/useCompanyAssessmentQueries";

import { CompanyAssessmentsTableComponent } from "./_components/CompanyAssessmentsTableComponent";
import { CompanyAssessmentDetailModal } from "./_components/CompanyAssessmentDetailModal";

export default function CompanyAssessmentsPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Penilaian Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("industry-assessments:read");
  const canCreate = hasPermission("industry-assessments:create");

  // Search & Pagination Hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, setPage]);

  // Selected assessment for score detail modal
  const [selectedAssessment, setSelectedAssessment] = useState<CompanyAssessment | null>(null);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, debouncedSearch]);

  // TanStack Queries
  const { data: queryResult, isLoading: isLoadingAssessments } = useCompanyAssessmentsQuery(queryParams, canRead);
  const { data: templatesQueryResult, isLoading: isLoadingTemplates } = useCompanyTemplatesQuery({ page: 1, per_page: 50 }, canRead);

  const assessmentsList: CompanyAssessment[] = queryResult?.data || [];
  const templatesList: AssessmentTemplate[] = templatesQueryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  // Compute stats
  const totalAssessments = total || assessmentsList.length;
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
        {!isLoadingTemplates && templatesList.length === 0 && (
          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-800">
            <Award size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-sm text-amber-900">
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
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="w-full md:w-80">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa atau NIS..."
            />
          </div>
        </div>

        {/* Data Table & Pagination */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <CompanyAssessmentsTableComponent
            assessments={assessmentsList}
            isLoading={isLoadingAssessments}
            onDetail={(item) => setSelectedAssessment(item)}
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
        {selectedAssessment && (
          <CompanyAssessmentDetailModal
            assessment={selectedAssessment}
            onClose={() => setSelectedAssessment(null)}
          />
        )}
      </div>
    </PermissionGate>
  );
}
