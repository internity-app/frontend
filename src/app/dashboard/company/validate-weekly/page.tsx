"use client";
import dynamic from "next/dynamic";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { academicService } from "@/services";
import { useAuthStore } from "@/stores/useAuthStore";

import { useDebounce } from "@/hooks/useDebounce";

const WeeklyDetailModal = dynamic(() => import("./_components/WeeklyDetailModal").then(mod => mod.WeeklyDetailModal), { ssr: false });
const WeeklyVerifyModal = dynamic(() => import("./_components/WeeklyVerifyModal").then(mod => mod.WeeklyVerifyModal), { ssr: false });


import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import { Major, ClassModel, InternshipPlacement, WeeklyApproval, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { TablePagination } from "@/components/ui/Table";

import { ClipboardCheck } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { ValidateWeeklyTableComponent } from "./_components/ValidateWeeklyTableComponent";
import { usePagination, useModalState } from "@/hooks";
import { useValidateWeeklyQuery } from "@/hooks/queries/useValidateJournalQueries";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";

export default function ValidateWeeklyPage() {
  const { hasPermission } = useAuthStore();

  const queryClient = useQueryClient();

  // Filters State using custom usePagination hook
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [schoolStatus, setSchoolStatus] = useState("");
  const [companyStatus, setCompanyStatus] = useState("");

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

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Modal States using custom useModalState hook
  const { isOpen: isDetailModalOpen, setIsOpen: setIsDetailModalOpen, selectedData: detailData, setSelectedData: setDetailData } = useModalState<WeeklyApproval>();
  const { isOpen: isVerifyModalOpen, setIsOpen: setIsVerifyModalOpen, selectedData: verifyData, setSelectedData: setVerifyData } = useModalState<WeeklyApproval>();



  // Permissions check
  const canRead = hasPermission("weekly-approvals:read");
  const canValidate = hasPermission("weekly-approvals:approve");

  useEffect(() => {
    setPage(1);
  }, [selectedClassId, selectedMajorId, schoolStatus, companyStatus, debouncedSearch, effectiveFilterPeriod, setPage]);

  // Fetch metadata options using TanStack Query hooks
  const { data: majorsData } = useMajorsQuery({ per_page: 100 });
  const { data: classesData } = useClassesQuery({ per_page: 100 });
  
  const allMajors = useMemo(() => majorsData?.data || [], [majorsData]);
  const allClasses = useMemo(() => classesData?.data || [], [classesData]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedClassId) p.class_id = selectedClassId;
    if (selectedMajorId) p.major_id = selectedMajorId;
    if (schoolStatus) p.school_status = schoolStatus;
    if (companyStatus) p.company_status = companyStatus;
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    return p;
  }, [page, perPage, debouncedSearch, selectedClassId, selectedMajorId, schoolStatus, companyStatus, effectiveFilterPeriod]);

  // TanStack Query
  const { data: queryResult, isLoading: isApprovalsLoading, error } = useValidateWeeklyQuery(queryParams, canRead);

  const approvalsList: WeeklyApproval[] = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  // Calculate week date ranges helper
  const getWeekDateRange = (placement: InternshipPlacement | undefined, weekNumber: number) => {
    const startDate = placement?.start_date ?? "";
    if (!placement || !startDate) return { text: "-", start: "", end: "" };
    
    const start = new Date(startDate);
    const weekStart = new Date(start.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
    
    const formatDate = (d: Date) => d.toISOString().split("T")[0];
    const formatDateIndo = (d: Date) => {
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    };
    
    return {
      text: `${formatDateIndo(weekStart)} s/d ${formatDateIndo(weekEnd)}`,
      start: formatDate(weekStart),
      end: formatDate(weekEnd)
    };
  };



  const handleOpenDetail = (app: WeeklyApproval) => {
    setDetailData(app);
    setIsDetailModalOpen(true);
  };

  const handleOpenVerify = (app: WeeklyApproval) => {
    setVerifyData(app);
    setIsVerifyModalOpen(true);
  };

  const handleVerifySuccess = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.validateWeekly() });
    setIsVerifyModalOpen(false);
    setVerifyData(null);
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Persetujuan Jurnal Mingguan Siswa"
          subtitle="Evaluasi dan berikan persetujuan ganda (sekolah & industri) beserta paraf digital terhadap laporan mingguan prakerin siswa."
          icon={ClipboardCheck}
        />

        {/* Filters Panel */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
          {/* Periode PKL */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-navy block">Periode PKL</label>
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

          {/* Search Student */}
          <div className="md:col-span-1 space-y-1.5">
            <label className="text-sm font-semibold text-navy block">Cari Siswa</label>
            <SearchInput
              placeholder="Cari nama/NIS..."
              value={searchQuery}
              onChange={setSearchQuery}
            />
          </div>

          {/* Competensi Keahlian */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-navy block">Jurusan</label>
            <Select
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId("");
              }}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...allMajors.map((m: Major) => ({ value: m.id.toString(), label: m.name }))
              ]}
            />
          </div>

          {/* Rombel Kelas */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-navy block">Kelas</label>
            <Select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c: ClassModel) => ({ value: c.id.toString(), label: c.name }))
              ]}
            />
          </div>

          {/* School Status */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-navy block">Validasi Sekolah</label>
            <Select
              value={schoolStatus}
              onChange={(e) => setSchoolStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Approved", label: "Disetujui Guru" },
                { value: "Pending", label: "Belum Disetujui" },
              ]}
            />
          </div>

          {/* Company Status */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-navy block">Validasi Industri</label>
            <Select
              value={companyStatus}
              onChange={(e) => setCompanyStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Approved", label: "Disetujui Pembimbing DUDI" },
                { value: "Pending", label: "Belum Disetujui" },
              ]}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <ValidateWeeklyTableComponent
            approvals={approvalsList}
            isLoading={isApprovalsLoading}
            canValidate={canValidate}
            currentPage={page}
            perPage={perPage}
            getWeekDateRange={getWeekDateRange}
            onVerify={handleOpenVerify}
            onDetail={handleOpenDetail}
            error={error as AxiosError<ApiErrorResponse> | null}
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

        {/* Detail Modal */}
        {detailData && (
          <WeeklyDetailModal
            isOpen={isDetailModalOpen}
            onClose={() => setIsDetailModalOpen(false)}
            selectedApproval={detailData}
            getWeekDateRange={getWeekDateRange}
            canValidate={canValidate}
            handleOpenVerify={handleOpenVerify}
          />
        )}

        {/* Verify Modal */}
        {verifyData && (
          <WeeklyVerifyModal
            isOpen={isVerifyModalOpen}
            onClose={() => setIsVerifyModalOpen(false)}
            selectedApproval={verifyData}
            getWeekDateRange={getWeekDateRange}
            onSuccess={handleVerifySuccess}
          />
        )}
      </div>
    </PermissionGate>
  );
}
