"use client";

import React, { useState, useEffect, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import PermissionGate from "@/components/auth/PermissionGate";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import { WeeklyReportsTableComponent } from "./_components/WeeklyReportsTableComponent";
import { WeeklySignModal } from "./_components/WeeklySignModal";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePagination } from "@/hooks";
import { useDebounce } from "@/hooks/useDebounce";
import { useWeeklyApprovalsQuery } from "@/hooks/queries/student/weeklyApprovalsQueries";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';
import { useClassesQuery } from '@/hooks/queries/school/classesQueries';
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { WeeklyApproval, Major, ClassModel, QueryParams } from "@/types";
import { Calendar, CheckCircle2, Clock, AlertTriangle, ShieldAlert } from "lucide-react";

export default function GeneralWeeklyReportsPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();

  const canRead = hasPermission("weekly-approvals:read");
  const canValidate = hasPermission("weekly-approvals:approve");
  const isStudent = hasRoleType("student");
  const isCompanyRole = hasRoleType("company");
  const linkedCompanyId =
    user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;

  // Pagination & Debounce
  const {
    currentPage: page,
    perPage,
    total,
    lastPage,
    setPerPage,
    goToPage: setPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  // Filters
  const [selectedYearId, setSelectedYearId] = useState("");
  const [selectedPeriodId, setSelectedPeriodId] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [schoolStatus, setSchoolStatus] = useState("");
  const [companyStatus, setCompanyStatus] = useState("");

  // Academic Year & Period queries (for non-student)
  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery(
    { per_page: 50 },
    !isStudent && canRead
  );
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery(
    {
      academic_year_id: effectiveYearId || undefined,
      per_page: 50,
    },
    !isStudent && canRead && Boolean(effectiveYearId)
  );
  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  // Majors & Classes queries (for non-student)
  const { data: majorsData } = useMajorsQuery({ per_page: 50 }, !isStudent && canRead);
  const { data: classesData } = useClassesQuery({ per_page: 50 }, !isStudent && canRead);

  const allMajors = useMemo(() => majorsData?.data || [], [majorsData]);
  const allClasses = useMemo(() => classesData?.data || [], [classesData]);

  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [
    debouncedSearch,
    effectivePeriodId,
    selectedMajorId,
    selectedClassId,
    schoolStatus,
    companyStatus,
    setPage,
  ]);

  // Query Parameters
  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (schoolStatus) p.school_status = schoolStatus;
    if (companyStatus) p.company_status = companyStatus;

    if (!isStudent) {
      if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
      if (selectedMajorId) p.major_id = selectedMajorId;
      if (selectedClassId) p.class_id = selectedClassId;
    }

    return p;
  }, [
    page,
    perPage,
    debouncedSearch,
    schoolStatus,
    companyStatus,
    isStudent,
    effectivePeriodId,
    selectedMajorId,
    selectedClassId,
  ]);

  const { data: queryResult, isLoading: isApprovalsLoading, error } = useWeeklyApprovalsQuery(
    queryParams
  );

  const approvalsList: WeeklyApproval[] = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  // Overview metrics calculation
  const { data: metricsData } = useWeeklyApprovalsQuery({ per_page: 100 });
  const allMetricApprovals = useMemo(() => metricsData?.data || [], [metricsData?.data]);

  const metrics = useMemo(() => {
    const totalCount = metricsData?.meta?.total || allMetricApprovals.length;
    const approvedBoth = allMetricApprovals.filter(
      (a) => a.school_status === "Approved" && a.company_status === "Approved"
    ).length;
    const pendingAny = allMetricApprovals.filter(
      (a) => a.school_status === "Pending" || a.company_status === "Pending"
    ).length;
    const rejectedAny = allMetricApprovals.filter(
      (a) => a.school_status === "Rejected" || a.company_status === "Rejected"
    ).length;

    return {
      total: totalCount,
      approved: approvedBoth,
      pending: pendingAny,
      rejected: rejectedAny,
    };
  }, [metricsData?.meta?.total, allMetricApprovals]);

  // Sign modal state
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [selectedApprovalForSign, setSelectedApprovalForSign] = useState<WeeklyApproval | null>(null);

  const handleOpenSign = (approval: WeeklyApproval) => {
    setSelectedApprovalForSign(approval);
    setSignModalOpen(true);
  };

  if (isCompanyRole && !linkedCompanyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy-internity">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Akun Anda belum terhubung ke instansi perusahaan mitra PKL mana pun. Silakan hubungi Admin
              Sekolah untuk menautkan akun Anda ke industri yang sesuai.
            </p>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Laporan & Persetujuan Mingguan"
          subtitle="Pantau dan kelola persetujuan laporan mingguan siswa prakerin antara pihak sekolah dan industri."
          icon={Calendar}
        />

        {/* 4 StatCards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Laporan"
            value={metrics.total}
            icon={Calendar}
            variant="teal-internity"
          />
          <StatCard
            title="Disetujui Lengkap"
            value={metrics.approved}
            icon={CheckCircle2}
            variant="success"
          />
          <StatCard
            title="Menunggu Persetujuan"
            value={metrics.pending}
            icon={Clock}
            variant="amber"
          />
          <StatCard
            title="Perlu Perbaikan / Ditolak"
            value={metrics.rejected}
            icon={AlertTriangle}
            variant="navy-internity"
          />
        </div>

        {/* Filters */}
        <FilterContainer
          hasActiveFilters={
            !isStudent
              ? !!(selectedYearId || selectedPeriodId || searchQuery || selectedMajorId || selectedClassId || schoolStatus || companyStatus)
              : !!(schoolStatus || companyStatus)
          }
          onReset={() => {
            if (!isStudent) {
              setSelectedYearId("");
              setSelectedPeriodId("");
              setSearchQuery("");
              setSelectedMajorId("");
              setSelectedClassId("");
            }
            setSchoolStatus("");
            setCompanyStatus("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            {!isStudent && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                  Cari Siswa
                </label>
                <SearchInput
                  placeholder="Cari nama atau NIS..."
                  value={searchQuery}
                  onChange={setSearchQuery}
                />
              </div>
            )}

            {!isStudent && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                  Tahun Ajaran
                </label>
                <Select
                  value={effectiveYearId}
                  onChange={(e) => {
                    setSelectedYearId(e.target.value);
                    setSelectedPeriodId("");
                  }}
                  disabled={isLoadingYears}
                  options={[
                    { value: "", label: "Semua Tahun Ajaran" },
                    ...years.map((y) => ({ value: String(y.id), label: y.name })),
                  ]}
                />
              </div>
            )}

            {!isStudent && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                  Periode PKL
                </label>
                <Select
                  value={effectivePeriodId}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
                  options={[
                    { value: "", label: "Semua Periode PKL" },
                    ...periods.map((p) => ({ value: String(p.id), label: p.name })),
                  ]}
                />
              </div>
            )}

            {!isStudent && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                  Jurusan
                </label>
                <Select
                  value={selectedMajorId}
                  onChange={(e) => {
                    setSelectedMajorId(e.target.value);
                    setSelectedClassId("");
                  }}
                  options={[
                    { value: "", label: "Semua Jurusan" },
                    ...allMajors.map((m: Major) => ({ value: String(m.id), label: m.name })),
                  ]}
                />
              </div>
            )}

            {!isStudent && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                  Kelas
                </label>
                <Select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  options={[
                    { value: "", label: "Semua Kelas" },
                    ...filteredClassesList.map((c: ClassModel) => ({
                      value: String(c.id),
                      label: c.name,
                    })),
                  ]}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Status Sekolah
              </label>
              <Select
                value={schoolStatus}
                onChange={(e) => setSchoolStatus(e.target.value)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "Approved", label: "Disetujui Guru" },
                  { value: "Pending", label: "Menunggu Guru" },
                  { value: "Rejected", label: "Ditolak Guru" },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Status Industri
              </label>
              <Select
                value={companyStatus}
                onChange={(e) => setCompanyStatus(e.target.value)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "Approved", label: "Disetujui DUDI" },
                  { value: "Pending", label: "Menunggu DUDI" },
                  { value: "Rejected", label: "Ditolak DUDI" },
                ]}
              />
            </div>
          </div>
        </FilterContainer>

        {/* Table & Pagination */}
        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <WeeklyReportsTableComponent
            approvals={approvalsList}
            isLoading={isApprovalsLoading}
            canValidate={canValidate}
            currentPage={page}
            perPage={perPage}
            onSign={handleOpenSign}
            error={error}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={approvalsList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isApprovalsLoading}
          />
        </div>

        {/* Quick Sign Modal */}
        {selectedApprovalForSign && (
          <WeeklySignModal
            isOpen={signModalOpen}
            onClose={() => {
              setSignModalOpen(false);
              setSelectedApprovalForSign(null);
            }}
            selectedApproval={selectedApprovalForSign}
          />
        )}
      </div>
    </PermissionGate>
  );
}
