"use client";
import dynamic from "next/dynamic";

import React, { useEffect, useState, useMemo, } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import Select from "@/components/ui/Select";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebounce } from "@/hooks/useDebounce";
import { Attendance, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Input from "@/components/ui/Input";
import { TablePagination } from "@/components/ui/Table";
import { UserCheck, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useModalState } from "@/hooks/useModalState";
const AttendanceVerifyModal = dynamic(() => import("./_components/AttendanceVerifyModal"), { ssr: false });
const ForceCheckoutModal = dynamic(() => import("./_components/ForceCheckoutModal"), { ssr: false });
const ManualAttendanceModal = dynamic(() => import("./_components/ManualAttendanceModal"), { ssr: false });
import { AttendanceTableComponent } from "./_components/AttendanceTableComponent";
import { useValidateAttendanceQuery } from "@/hooks/queries/useValidateAttendanceQueries";
import { useVerifyAttendanceMutation, useForceCheckoutMutation, useManualAttendanceMutation } from "@/hooks/mutations/useValidateAttendanceMutations";
import { VerifyAttendanceFormData, ForceCheckoutFormData, ManualAttendanceFormData } from "@/schemas";
import { usePagination } from "@/hooks";

export default function ValidateAttendancePage() {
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

  const { hasPermission } = useAuthStore();

  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const { isOpen: isVerifyModalOpen, setIsOpen: setIsVerifyModalOpen, selectedData: selectedAttendance, setSelectedData: setSelectedAttendance } = useModalState<Attendance>();

  const { isOpen: isForceCheckoutOpen, setIsOpen: setIsForceCheckoutOpen, selectedData: selectedForceCheckoutAttendance, setSelectedData: setSelectedForceCheckoutAttendance } = useModalState<Attendance>();

  const { isOpen: isManualAbsenOpen, setIsOpen: setIsManualAbsenOpen } = useModalState<void>();

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("validate-attendances:read");
  const canValidate = hasPermission("validate-attendances:approve");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, startDate, endDate, effectivePeriodId, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page,
      per_page: perPage,
      start_date: startDate,
      end_date: endDate,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, startDate, endDate, debouncedSearch, effectivePeriodId]);

  const { data: queryResult, isLoading, error } = useValidateAttendanceQuery(queryParams, canRead);
  const verifyAttendanceMutation = useVerifyAttendanceMutation();
  const forceCheckoutMutation = useForceCheckoutMutation();
  const manualAttendanceMutation = useManualAttendanceMutation();

  const attendances: Attendance[] = (queryResult?.data as Attendance[]) || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const handleOpenVerify = (attendance: Attendance) => {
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
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleOpenForceCheckout = (attendance: Attendance) => {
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
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleManualAbsenSubmit = async (data: ManualAttendanceFormData) => {
    try {
      await manualAttendanceMutation.mutateAsync(data);
      setIsManualAbsenOpen(false);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Validasi Presensi Siswa"
          subtitle="Tinjau absensi harian, verifikasi WFH/lapangan, dan setujui lembur siswa secara langsung."
          icon={UserCheck}
          action={
            <PermissionGate canAccess={canValidate}>
              <Button
                variant="solid"
                onClick={() => setIsManualAbsenOpen(true)}
              >
                <Plus size={16} className="mr-2" />
                Absen Manual
              </Button>
            </PermissionGate>
          }
        />

        <div className="flex flex-col md:flex-row flex-wrap gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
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
          <div className="w-full md:w-48">
            <Input
              type="date"
              label="Tanggal Mulai"
              id="start_date_picker"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
              }}
            />
          </div>

          <div className="w-full md:w-48">
            <Input
              type="date"
              label="Tanggal Akhir"
              id="end_date_picker"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
              }}
            />
          </div>

          <div className="flex-1 space-y-1.5">
            <label htmlFor="search_input" className="text-sm font-semibold text-navy block">Cari Siswa</label>
            <SearchInput
              placeholder="Ketik nama siswa..."
              value={searchQuery}
              onChange={setSearchQuery}
            />
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <AttendanceTableComponent
            items={attendances}
            isLoading={isLoading}
            canValidate={canValidate}
            currentPage={page}
            itemsPerPage={perPage}
            onOpenVerify={handleOpenVerify}
            onOpenForceCheckout={handleOpenForceCheckout}
            error={error as AxiosError<ApiErrorResponse> | null}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={attendances.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        <AttendanceVerifyModal
          isOpen={isVerifyModalOpen}
          onClose={() => setIsVerifyModalOpen(false)}
          onSubmit={handleVerifySubmit}
          selectedAttendance={selectedAttendance}
          isPending={verifyAttendanceMutation.isPending}
        />

        <ForceCheckoutModal
          isOpen={isForceCheckoutOpen}
          onClose={() => setIsForceCheckoutOpen(false)}
          onSubmit={handleForceCheckoutSubmit}
          selectedAttendance={selectedForceCheckoutAttendance}
          isPending={forceCheckoutMutation.isPending}
        />

        <ManualAttendanceModal
          isOpen={isManualAbsenOpen}
          onClose={() => setIsManualAbsenOpen(false)}
          onSubmit={handleManualAbsenSubmit}
          isPending={manualAttendanceMutation.isPending}
        />
      </div>
    </PermissionGate>
  );
}
