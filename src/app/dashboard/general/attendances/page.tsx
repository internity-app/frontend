"use client";

import dynamic from "next/dynamic";
import React, { useEffect, useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import PermissionGate from "@/components/auth/PermissionGate";
import Select from "@/components/ui/Select";
import FilterContainer from "@/components/ui/FilterContainer";
import SearchInput from "@/components/ui/SearchInput";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { TablePagination } from "@/components/ui/Table";
import { AttendancesTableComponent } from "./_components/AttendancesTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePagination, useDebounce } from "@/hooks";
import { useModalState } from "@/hooks/useModalState";
import { useAttendancesQuery } from "@/hooks/queries/student/attendancesQueries";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useVerifyAttendanceMutation, useForceCheckoutMutation, useManualAttendanceMutation } from "@/hooks/mutations/student/attendancesMutations";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { AttendanceRecord, QueryParams } from "@/types";
import { VerifyAttendanceFormData, ForceCheckoutFormData, ManualAttendanceFormData } from "@/schemas";
import { ROLE_IDS } from "@/constants/roles";
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Plus,
} from "lucide-react";

const AttendanceVerifyModal = dynamic(
  () => import("./_components/AttendanceVerifyModal"),
  { ssr: false }
);
const ManualAttendanceModal = dynamic(
  () => import("./_components/ManualAttendanceModal"),
  { ssr: false }
);
const ForceCheckoutModal = dynamic(
  () => import("./_components/ForceCheckoutModal"),
  { ssr: false }
);

export default function AttendancesPage() {
  const { hasPermission, hasRoleType, hasRole } = useAuthStore();
  const isStudent = hasRoleType("student");
  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);

  const canRead =
    hasPermission("attendances:read") ||
    hasPermission("validate-attendances:read") ||
    isStudent;

  const canValidate =
    hasPermission("validate-attendances:approve") ||
    hasRoleType("company") ||
    isSuperAdmin;

  const canManual =
    hasPermission("validate-attendances:approve") ||
    hasRoleType("company") ||
    hasRoleType("school") ||
    isSuperAdmin;

  // Pagination hook
  const {
    currentPage: page,
    perPage,
    total,
    lastPage,
    setPerPage,
    goToPage: setPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const [selectedYearId, setSelectedYearId] = useState("");
  const [selectedPeriodId, setSelectedPeriodId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("");

  // Academic structure queries for supervisors & admin
  const { data: yearsData } = useAcademicYearsQuery({ per_page: 50 }, !isStudent);
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData } = useInternshipPeriodsQuery(
    { academic_year_id: effectiveYearId || undefined, per_page: 50 },
    !isStudent && Boolean(effectiveYearId)
  );
  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  // Modals state
  const {
    isOpen: isVerifyModalOpen,
    setIsOpen: setIsVerifyModalOpen,
    selectedData: selectedAttendance,
    setSelectedData: setSelectedAttendance,
  } = useModalState<AttendanceRecord>();

  const {
    isOpen: isForceCheckoutOpen,
    setIsOpen: setIsForceCheckoutOpen,
    selectedData: selectedForceCheckoutAttendance,
    setSelectedData: setSelectedForceCheckoutAttendance,
  } = useModalState<AttendanceRecord>();

  const {
    isOpen: isManualModalOpen,
    setIsOpen: setIsManualModalOpen,
  } = useModalState<void>();

  // Mutations
  const verifyAttendanceMutation = useVerifyAttendanceMutation();
  const forceCheckoutMutation = useForceCheckoutMutation();
  const manualAttendanceMutation = useManualAttendanceMutation();

  // Reset page to 1 on filter changes
  useEffect(() => {
    setPage(1);
  }, [
    debouncedSearch,
    selectedYearId,
    selectedPeriodId,
    startDate,
    endDate,
    statusFilter,
    verificationFilter,
    setPage,
  ]);

  // Query parameters
  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedPeriodId) p.internship_period_id = selectedPeriodId;
    if (startDate) p.start_date = startDate;
    if (endDate) p.end_date = endDate;
    if (statusFilter) p.status = statusFilter;
    if (verificationFilter) p.verification_status = verificationFilter;
    return p;
  }, [
    page,
    perPage,
    debouncedSearch,
    selectedPeriodId,
    startDate,
    endDate,
    statusFilter,
    verificationFilter,
  ]);

  const { data: response, isLoading, error } = useAttendancesQuery(queryParams, canRead);
  const attendancesList = response?.data || [];

  useEffect(() => {
    if (response?.meta) {
      setPaginationMeta(response.meta);
    }
  }, [response, setPaginationMeta]);

  // Calculate metrics for 4 StatCards
  const { data: allDataResponse } = useAttendancesQuery({ per_page: 100 }, canRead);
  const allAttendances = useMemo(() => allDataResponse?.data || [], [allDataResponse?.data]);

  const metrics = useMemo(() => {
    const totalCount = allDataResponse?.meta?.total || allAttendances.length;
    const presentCount = allAttendances.filter((a) => a.attendance_status === "Present" || a.attendance_status === "Hadir").length;
    const lateCount = allAttendances.filter((a) => a.attendance_status === "Late" || a.attendance_status === "Terlambat").length;
    const otherCount = allAttendances.filter(
      (a) =>
        a.attendance_status === "Absent" ||
        a.attendance_status === "Alpa" ||
        a.attendance_status === "Leave" ||
        a.attendance_status === "Sick" ||
        a.attendance_status === "Permission"
    ).length;

    return {
      total: totalCount,
      present: presentCount,
      late: lateCount,
      other: otherCount,
    };
  }, [allDataResponse?.meta?.total, allAttendances]);

  // Action handlers
  const handleOpenVerify = (attendance: AttendanceRecord) => {
    setSelectedAttendance(attendance);
    setIsVerifyModalOpen(true);
  };

  const handleVerifySubmit = async (data: VerifyAttendanceFormData) => {
    if (!selectedAttendance) return;
    try {
      await verifyAttendanceMutation.mutateAsync({
        id: selectedAttendance.id,
        data,
      });
      setIsVerifyModalOpen(false);
      setSelectedAttendance(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenForceCheckout = (attendance: AttendanceRecord) => {
    setSelectedForceCheckoutAttendance(attendance);
    setIsForceCheckoutOpen(true);
  };

  const handleForceCheckoutSubmit = async (data: ForceCheckoutFormData) => {
    if (!selectedForceCheckoutAttendance) return;
    try {
      await forceCheckoutMutation.mutateAsync({
        id: selectedForceCheckoutAttendance.id,
        data,
      });
      setIsForceCheckoutOpen(false);
      setSelectedForceCheckoutAttendance(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleManualSubmit = async (data: ManualAttendanceFormData) => {
    try {
      await manualAttendanceMutation.mutateAsync(data);
      setIsManualModalOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Presensi & Kehadiran PKL"
          subtitle="Pantau riwayat absensi harian dan validasi kehadiran praktik kerja lapangan."
          icon={Clock}
          action={
            canManual ? (
              <Button
                variant="teal-internity"
                size="sm"
                onClick={() => setIsManualModalOpen(true)}
              >
                <Plus size={16} className="mr-1.5" />
                Input Presensi Manual
              </Button>
            ) : undefined
          }
        />

        {/* 4 StatCards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Presensi"
            value={metrics.total}
            icon={Clock}
            variant="teal-internity"
          />
          <StatCard
            title="Hadir Tepat Waktu"
            value={metrics.present}
            icon={CheckCircle2}
            variant="success"
          />
          <StatCard
            title="Terlambat"
            value={metrics.late}
            icon={AlertTriangle}
            variant="amber"
          />
          <StatCard
            title="Izin / Sakit / Alpa"
            value={metrics.other}
            icon={FileText}
            variant="navy-internity"
          />
        </div>

        {/* Filter Bar */}
        <FilterContainer
          hasActiveFilters={Boolean(searchQuery || effectiveYearId || selectedPeriodId || statusFilter || verificationFilter || startDate || endDate)}
          onReset={() => {
            setSearchQuery("");
            setSelectedPeriodId("");
            setStatusFilter("");
            setVerificationFilter("");
            setStartDate("");
            setEndDate("");
            if (years.length > 0) {
              const active = years.find((y) => y.is_active);
              setSelectedYearId(active ? String(active.id) : "");
            }
          }}
          className="mb-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Pencarian
              </label>
              <SearchInput
                placeholder="Cari siswa, NIS, atau catatan..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>

            {!isStudent && (
              <>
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
                    options={[
                      { value: "", label: "Semua Tahun Ajaran" },
                      ...years.map((y) => ({ value: String(y.id), label: y.name })),
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                    Periode PKL
                  </label>
                  <Select
                    value={selectedPeriodId}
                    onChange={(e) => setSelectedPeriodId(e.target.value)}
                    options={[
                      { value: "", label: "Semua Periode" },
                      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
                    ]}
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Status Kehadiran
              </label>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "Present", label: "Hadir" },
                  { value: "Late", label: "Terlambat" },
                  { value: "Leave", label: "Izin / Sakit" },
                  { value: "Absent", label: "Alpa" },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Status Validasi
              </label>
              <Select
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Validasi" },
                  { value: "Approved", label: "Disetujui" },
                  { value: "Pending", label: "Menunggu (Pending)" },
                  { value: "Rejected", label: "Ditolak" },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Dari Tanggal
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Sampai Tanggal
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </FilterContainer>

        {/* Table Component */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <AttendancesTableComponent
            attendances={attendancesList}
            isLoading={isLoading}
            canValidate={canValidate}
            currentPage={page}
            perPage={perPage}
            onOpenVerify={handleOpenVerify}
            onOpenForceCheckout={handleOpenForceCheckout}
            error={error}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={attendancesList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        {/* Dynamic Modals */}
        <AttendanceVerifyModal
          isOpen={isVerifyModalOpen}
          onClose={() => {
            setIsVerifyModalOpen(false);
            setSelectedAttendance(null);
          }}
          onSubmit={handleVerifySubmit}
          selectedAttendance={selectedAttendance}
          isPending={verifyAttendanceMutation.isPending}
          readOnly={!canValidate}
        />

        <ForceCheckoutModal
          isOpen={isForceCheckoutOpen}
          onClose={() => {
            setIsForceCheckoutOpen(false);
            setSelectedForceCheckoutAttendance(null);
          }}
          onSubmit={handleForceCheckoutSubmit}
          selectedAttendance={selectedForceCheckoutAttendance}
          isPending={forceCheckoutMutation.isPending}
        />

        <ManualAttendanceModal
          isOpen={isManualModalOpen}
          onClose={() => setIsManualModalOpen(false)}
          onSubmit={handleManualSubmit}
          isPending={manualAttendanceMutation.isPending}
        />
      </div>
    </PermissionGate>
  );
}
