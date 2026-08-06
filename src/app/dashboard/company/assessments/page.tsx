"use client";

import React, { useState, useEffect, useCallback } from "react";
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
import { assessmentService } from "@/services";
import { AssessmentTemplate, CompanyAssessment, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { getErrorMessage } from "@/lib/utils";
import { toast } from "@/lib/toast";

import { CompanyAssessmentsTableComponent } from "./_components/CompanyAssessmentsTableComponent";
import { CompanyAssessmentDetailModal } from "./_components/CompanyAssessmentDetailModal";

export default function CompanyAssessmentsPage() {
  const { isLoading: authLoading, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Penilaian Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("industry-assessments:read");
  const canCreate = hasPermission("industry-assessments:create");

  // Search & Pagination Hook
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage } = usePagination();

  // States
  const [assessmentsList, setAssessmentsList] = useState<CompanyAssessment[]>([]);
  const [paginationMeta, setPaginationMetaState] = useState<PaginatedMeta>({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: DEFAULT_PAGE_SIZE,
    from: 0,
    to: 0,
  });
  const [isLoadingAssessments, setIsLoadingAssessments] = useState(true);

  const [templatesList, setTemplatesList] = useState<AssessmentTemplate[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);

  // Selected assessment for score detail modal
  const [selectedAssessment, setSelectedAssessment] = useState<CompanyAssessment | null>(null);

  // 1. Fetch Company Assessments List (GET /v1/company/assessments)
  const fetchAssessments = useCallback(async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingAssessments(true);
      const params: Record<string, unknown> = {
        page: currentPage,
        per_page: perPage,
      };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const res = await assessmentService.getCompanyAssessments(params);
      const fetchedData = (res.data?.data || []) as unknown as CompanyAssessment[];
      const meta = res.data?.meta || {
        current_page: currentPage,
        last_page: 1,
        total: fetchedData.length,
        per_page: perPage,
        from: 1,
        to: fetchedData.length,
      };
      setAssessmentsList(fetchedData);
      setPaginationMetaState(meta);
      setPaginationMeta(meta);
    } catch (err) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsLoadingAssessments(false);
    }
  }, [authLoading, canRead, currentPage, perPage, debouncedSearch, setPaginationMeta]);

  useEffect(() => {
    fetchAssessments();
  }, [fetchAssessments]);

  // 2. Fetch Templates
  const fetchTemplates = useCallback(async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingTemplates(true);
      const res = await assessmentService.getCompanyTemplates({ page: 1, per_page: 50 });
      setTemplatesList(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingTemplates(false);
    }
  }, [authLoading, canRead]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  // Compute stats
  const totalAssessments = paginationMeta.total || assessmentsList.length;
  const avgScore = assessmentsList.length > 0
    ? (assessmentsList.reduce((acc, curr) => acc + (Number(curr.total_score) || 0), 0) / assessmentsList.length).toFixed(1)
    : "0";

  return (
    <PermissionGate canAccess={canRead}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        {/* Header Halaman */}
        <PageHeader
          title="Penilaian Siswa PKL (Industri)"
          subtitle="Daftar riwayat evaluasi kinerja, disiplin, dan keahlian teknis siswa PKL yang telah dinilai."
          icon={Award}
          action={
            <PermissionGate canAccess={canCreate}>
              <Link href="/dashboard/company/assessments/create">
                <Button variant="solid" className="flex items-center gap-2 cursor-pointer">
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
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="w-full md:w-80">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa atau NIS..."
            />
          </div>
        </div>

        {/* Modular Table & Pagination */}
        <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
          <CompanyAssessmentsTableComponent
            assessments={assessmentsList}
            isLoading={isLoadingAssessments}
            onDetail={(item) => setSelectedAssessment(item)}
          />

          <TablePagination
            current_page={paginationMeta.current_page}
            last_page={paginationMeta.last_page}
            total={paginationMeta.total}
            per_page={paginationMeta.per_page}
            dataCount={assessmentsList.length}
            onPageChange={(page) => goToPage(page)}
            onPerPageChange={setPerPage}
            isLoading={isLoadingAssessments}
          />
        </div>

        {/* Rincian Skor Detail Modal */}
        <CompanyAssessmentDetailModal
          assessment={selectedAssessment}
          onClose={() => setSelectedAssessment(null)}
        />
      </div>
    </PermissionGate>
  );
}
