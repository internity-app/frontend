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

import { useModalState } from "@/hooks/useModalState";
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

  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  // Modals & States using standard generic hooks
  const { isOpen: isVerifyModalOpen, setIsOpen: setIsVerifyModalOpen, selectedData: selectedAttendance, setSelectedData: setSelectedAttendance } = useModalState<Attendance>();
  const [notes, setNotes] = useState<string>("");
  const [isOvertime, setIsOvertime] = useState<boolean>(false);
  const [verificationStatus, setVerificationStatus] = useState<string>("Approved");

  // Force Check-Out Modal State
  const { isOpen: isForceCheckoutOpen, setIsOpen: setIsForceCheckoutOpen, selectedData: selectedForceCheckoutAttendance, setSelectedData: setSelectedForceCheckoutAttendance } = useModalState<Attendance>();
  const [forceCheckoutTime, setForceCheckoutTime] = useState<string>("17:05");

  // Manual Absen Modal State
  const { isOpen: isManualAbsenOpen, setIsOpen: setIsManualAbsenOpen } = useModalState<void>();
  const [isStoringManual, setIsStoringManual] = useState<boolean>(false);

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
  }, [debouncedSearch, startDate, endDate, setPage]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = {
      page,
      per_page: perPage,
      start_date: startDate,
      end_date: endDate,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, startDate, endDate, debouncedSearch]);

  // TanStack Query & Mutations
  const { data: queryResult, isLoading } = useValidateAttendanceQuery(queryParams, canRead);
  const verifyAttendanceMutation = useVerifyAttendanceMutation();
  const forceCheckoutMutation = useForceCheckoutMutation();

  const attendances: Attendance[] = (queryResult?.data as Attendance[]) || [];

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
    setSelectedForceCheckoutAttendance(attendance);
    setForceCheckoutTime("17:05");
    setIsForceCheckoutOpen(true);
  };

  const handleForceCheckoutSubmit = async (data: Record<string, unknown>) => {
    if (!selectedForceCheckoutAttendance) return;
    try {
      await forceCheckoutMutation.mutateAsync({
        id: selectedForceCheckoutAttendance.id,
        data: {
          notes: (data.notes as string)?.trim() || undefined,
        },
      });
      setIsForceCheckoutOpen(false);
      setSelectedForceCheckoutAttendance(null);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleManualAbsenSubmit = async (data: { studentId: number, date: string }) => {
    if (isStoringManual) return;
    setIsStoringManual(true);

    try {
      await attendanceService.manualCheckin({
        student_id: data.studentId,
        date: data.date,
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

        <ForceCheckoutModal
          isOpen={isForceCheckoutOpen}
          onClose={() => setIsForceCheckoutOpen(false)}
          onSubmit={handleForceCheckoutSubmit}
          selectedAttendance={selectedForceCheckoutAttendance}
          forceCheckoutTime={forceCheckoutTime}
          notes={notes}
          isPending={forceCheckoutMutation.isPending}
        />

        {/* Manual Absen Modal */}
        <ManualAttendanceModal
          isOpen={isManualAbsenOpen}
          onClose={() => setIsManualAbsenOpen(false)}
          onSubmit={handleManualAbsenSubmit}
          isStoringManual={isStoringManual}
        />
      </div>
    </PermissionGate>
  );
}
