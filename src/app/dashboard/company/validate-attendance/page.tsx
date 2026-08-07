"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useDebounce } from "@/hooks/useDebounce";
import { Attendance } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Input from "@/components/ui/Input";
import { TablePagination } from "@/components/ui/Table";
import { UserCheck, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAttendanceValidationState } from "./hooks/useAttendanceValidationState";
import AttendanceVerifyModal from "./components/AttendanceVerifyModal";
import ForceCheckoutModal from "./components/ForceCheckoutModal";
import ManualAttendanceModal from "./components/ManualAttendanceModal";
import { AttendanceTableComponent } from "./components/AttendanceTableComponent";
import { useValidateAttendanceQuery } from "@/hooks/queries/useValidateAttendanceQueries";
import { useVerifyAttendanceMutation, useForceCheckoutMutation } from "@/hooks/mutations/useValidateAttendanceMutations";
import { attendanceService } from "@/services";
import { toast } from "@/lib/toast";
import { usePagination } from "@/hooks";

export default function ValidateAttendancePage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Custom State Hook
  const {
    selectedDate, setSelectedDate,
    searchQuery, setSearchQuery,
    selectedAttendance, setSelectedAttendance,
    notes, setNotes,
    isOvertime, setIsOvertime,
    verificationStatus, setVerificationStatus,
    isVerifyModalOpen, setIsVerifyModalOpen,
    isForceCheckoutOpen, setIsForceCheckoutOpen,
    forceCheckoutTime, setForceCheckoutTime,
    isManualAbsenOpen, setIsManualAbsenOpen,
    isStoringManual, setIsStoringManual
  } = useAttendanceValidationState();

  const debouncedSearch = useDebounce(searchQuery, 400);

  // Pagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Validasi Presensi & Lembur");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("validate-attendances:read");
  const canValidate = hasPermission("validate-attendances:update");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedDate, setPage]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = {
      page,
      per_page: perPage,
      start_date: selectedDate,
      end_date: selectedDate,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, selectedDate, debouncedSearch]);

  // TanStack Query & Mutations
  const { data: queryResult, isLoading } = useValidateAttendanceQuery(queryParams, canRead);
  const verifyAttendanceMutation = useVerifyAttendanceMutation();
  const forceCheckoutMutation = useForceCheckoutMutation();

  const attendances: Attendance[] = (queryResult?.data || []) as unknown as Attendance[];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const handleOpenVerify = (attendance: Attendance) => {
    setSelectedAttendance(attendance);
    setVerificationStatus(attendance.verification_status || "Approved");
    setIsOvertime(!!attendance.is_overtime);
    setNotes(attendance.notes ?? "");
    setIsVerifyModalOpen(true);
  };

  const handleVerifySubmit = async (data: Record<string, unknown>) => {
    if (!selectedAttendance) return;
    try {
      await verifyAttendanceMutation.mutateAsync({
        id: selectedAttendance.id,
        data: {
          verification_status: data.verification_status as string,
          notes: (data.notes as string)?.trim() || undefined,
        },
      });
      setIsVerifyModalOpen(false);
      setSelectedAttendance(null);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleOpenForceCheckout = (attendance: Attendance) => {
    setSelectedAttendance(attendance);
    setForceCheckoutTime("17:05");
    setIsForceCheckoutOpen(true);
  };

  const handleForceCheckoutSubmit = async (data: Record<string, unknown>) => {
    if (!selectedAttendance) return;
    try {
      await forceCheckoutMutation.mutateAsync({
        id: selectedAttendance.id,
        data: {
          notes: (data.notes as string)?.trim() || undefined,
        },
      });
      setIsForceCheckoutOpen(false);
      setSelectedAttendance(null);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleManualAbsenSubmit = async (studentId: number) => {
    if (isStoringManual) return;
    setIsStoringManual(true);

    try {
      await attendanceService.manualCheckin({
        student_id: studentId,
        date: selectedDate,
      });
      toast.success("Presensi manual berhasil disimpan.");
      setIsManualAbsenOpen(false);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setIsStoringManual(false);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Validasi Presensi & Lembur Siswa"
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
        <div className="flex flex-col md:flex-row gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="w-full md:w-48">
            <Input
              type="date"
              label="Tanggal Peninjauan"
              id="date_picker"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
              }}
            />
          </div>

          <div className="flex-1 space-y-1.5">
            <label htmlFor="search_input" className="text-sm font-semibold text-zinc-700 block">Cari Siswa</label>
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
          verificationStatus={verificationStatus}
          isOvertime={isOvertime}
          notes={notes}
          isPending={verifyAttendanceMutation.isPending}
        />

        {/* Force Checkout Modal */}
        <ForceCheckoutModal
          isOpen={isForceCheckoutOpen}
          onClose={() => setIsForceCheckoutOpen(false)}
          onSubmit={handleForceCheckoutSubmit}
          selectedAttendance={selectedAttendance}
          forceCheckoutTime={forceCheckoutTime}
          notes={notes}
          isPending={forceCheckoutMutation.isPending}
        />

        {/* Manual Absen Modal */}
        <ManualAttendanceModal
          isOpen={isManualAbsenOpen}
          onClose={() => setIsManualAbsenOpen(false)}
          onSubmit={handleManualAbsenSubmit}
          selectedDate={selectedDate}
          isStoringManual={isStoringManual}
        />
      </div>
    </PermissionGate>
  );
}
