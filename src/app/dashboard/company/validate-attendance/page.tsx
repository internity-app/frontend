"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useDebounce } from "@/hooks/useDebounce";
import { Attendance } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "@/lib/toast";
import SearchInput from "@/components/ui/SearchInput";
import Input from "@/components/ui/Input";
import { TablePagination } from "@/components/ui/Table";
import { UserCheck, RefreshCw, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAttendanceValidationState } from "./hooks/useAttendanceValidationState";
import AttendanceVerifyModal from "./components/AttendanceVerifyModal";
import ForceCheckoutModal from "./components/ForceCheckoutModal";
import ManualAttendanceModal from "./components/ManualAttendanceModal";
import { AttendanceTableComponent } from "./components/AttendanceTableComponent";
import { attendanceService } from "@/services";

export default function ValidateAttendancePage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Custom State Hook
  const {
    selectedDate, setSelectedDate,
    searchQuery, setSearchQuery,
    currentPage, setCurrentPage,
    itemsPerPage, setItemsPerPage,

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

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Validasi Presensi & Lembur");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("validate-attendances:read");
  const canValidate = hasPermission("validate-attendances:update");

  // ==========================================
  //  FETCHING ATTENDANCE DATA FROM BACKEND
  // ==========================================
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAttendances = async () => {
    if (authLoading) return;
    try {
      setIsLoading(true);
      const res = await attendanceService.getAttendances({
        start_date: selectedDate,
        end_date: selectedDate,
        search: debouncedSearch.trim() || undefined,
        page: currentPage,
        per_page: itemsPerPage
      });
      setAttendances(res.data?.data || []);
      setTotalCount(res.data?.meta?.total || res.data?.data?.length || 0);
    } catch (err) {
      console.error(err);
      toast.error("Gagal mengambil data presensi.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedDate]);

  useEffect(() => {
    fetchAttendances();
  }, [selectedDate, debouncedSearch, currentPage, itemsPerPage, authLoading]);

  const handleOpenVerify = (attendance: Attendance) => {
    setSelectedAttendance(attendance);
    setVerificationStatus(attendance.verification_status || "Approved");
    setIsOvertime(!!attendance.is_overtime);
    setNotes(attendance.notes ?? "");
    setIsVerifyModalOpen(true);
  };

  const [isSubmitPending, setIsSubmitPending] = useState(false);
  const isSubmitPendingRef = useRef(false);

  const handleVerifySubmit = async (data: Record<string, unknown>) => {
    if (isSubmitPendingRef.current || !selectedAttendance) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    try {
      await attendanceService.verifyAttendance(selectedAttendance.id, {
        verification_status: data.verification_status as string,
        notes: (data.notes as string)?.trim() || undefined
      });
      toast.success("Status absensi berhasil diperbarui.");
      setIsVerifyModalOpen(false);
      setSelectedAttendance(null);
      fetchAttendances();
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat memproses.");
    } finally {
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
    }
  };

  const handleOpenForceCheckout = (attendance: Attendance) => {
    setSelectedAttendance(attendance);
    setForceCheckoutTime("17:05");
    setIsForceCheckoutOpen(true);
  };

  const handleForceCheckoutSubmit = async (data: Record<string, unknown>) => {
    if (isSubmitPendingRef.current || !selectedAttendance) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    try {
      await attendanceService.forceCheckout(selectedAttendance.id, {
        notes: (data.notes as string)?.trim() || undefined
      });
      toast.success("Berhasil melakukan force checkout.");
      setIsForceCheckoutOpen(false);
      setSelectedAttendance(null);
      fetchAttendances();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan.");
    } finally {
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
    }
  };

  const handleManualAbsenSubmit = async (studentId: number) => {
    if (isStoringManual) return;
    setIsStoringManual(true);

    try {
      await attendanceService.manualCheckin({
        student_id: studentId,
        date: selectedDate
      });
      toast.success("Presensi manual berhasil disimpan.");
      setIsManualAbsenOpen(false);
      fetchAttendances();
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Gagal menyimpan absensi manual.");
    } finally {
      setIsStoringManual(false);
    }
  };

  const totalPages = Math.ceil(totalCount / itemsPerPage);

  return (
    <PermissionGate canAccess={canRead}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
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
        <div className="flex flex-col md:flex-row gap-4 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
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
        <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
          {isLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-sm transition-all">
              <RefreshCw size={24} className="text-zinc-500 animate-spin" />
            </div>
          )}
          <div className={`overflow-x-auto transition duration-250 ${isLoading ? "blur-[1.5px]" : ""}`}>
            <AttendanceTableComponent
              items={attendances}
              isLoading={isLoading}
              canValidate={canValidate}
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              onOpenVerify={handleOpenVerify}
              onOpenForceCheckout={handleOpenForceCheckout}
            />
          </div>

          <TablePagination
            current_page={currentPage}
            last_page={totalPages || 1}
            total={totalCount}
            per_page={itemsPerPage}
            dataCount={attendances.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setItemsPerPage}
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
          isPending={isSubmitPending}
        />

        {/* Force Checkout Modal */}
        <ForceCheckoutModal
          isOpen={isForceCheckoutOpen}
          onClose={() => setIsForceCheckoutOpen(false)}
          onSubmit={handleForceCheckoutSubmit}
          selectedAttendance={selectedAttendance}
          forceCheckoutTime={forceCheckoutTime}
          notes={notes}
          isPending={isSubmitPending}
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
