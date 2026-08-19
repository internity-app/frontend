"use client";
import dynamic from "next/dynamic";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { academicService } from "@/services";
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
  const { hasPermission } = useAuthStore();

  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);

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

  // Modals & States using standard generic hooks
  const { isOpen: isVerifyModalOpen, setIsOpen: setIsVerifyModalOpen, selectedData: selectedAttendance, setSelectedData: setSelectedAttendance } = useModalState<Attendance>();

  // Force Check-Out Modal State
  const { isOpen: isForceCheckoutOpen, setIsOpen: setIsForceCheckoutOpen, selectedData: selectedForceCheckoutAttendance, setSelectedData: setSelectedForceCheckoutAttendance } = useModalState<Attendance>();

  // Manual Absen Modal State
  const { isOpen: isManualAbsenOpen, setIsOpen: setIsManualAbsenOpen } = useModalState<void>();

  // Pagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("validate-attendances:read");
  const canValidate = hasPermission("validate-attendances:approve");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, startDate, endDate, effectiveFilterPeriod, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page,
      per_page: perPage,
      start_date: startDate,
      end_date: endDate,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    return p;
  }, [page, perPage, startDate, endDate, debouncedSearch, effectiveFilterPeriod]);

  // TanStack Query & Mutations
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

        {/* Filter and search panel */}
        <div className="flex flex-col md:flex-row flex-wrap gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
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

        {/* Attendance List Table */}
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

        {/* Verification Modal */}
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

        {/* Manual Absen Modal */}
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
