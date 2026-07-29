"use client";

import React, { useEffect, useMemo, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { Student, Attendance, InternshipPlacement } from "@/types";
import { DEFAULT_PAGE_SIZE, ATTENDANCE_STATUS_VARIANTS } from "@/constants";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "@/lib/toast";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
import { UserCheck, 
  AlertTriangle, 
  Info,
  RefreshCw,
  Plus, ShieldAlert } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

// Sub-components & Hooks imports
import { useAttendanceValidationState } from "./hooks/useAttendanceValidationState";
import AttendanceVerifyModal from "./components/AttendanceVerifyModal";
import ForceCheckoutModal from "./components/ForceCheckoutModal";
import ManualAttendanceModal from "./components/ManualAttendanceModal";
import { AttendanceTableComponent } from "./components/AttendanceTableComponent";
import { attendanceService, placementService } from "@/services";

interface MergedAttendanceItem {
  id: number;
  placement: InternshipPlacement | null;
  student: Student | null;
  attendance: Attendance | null;
}

export default function ValidateAttendancePage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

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
    selectedStudentForManual, setSelectedStudentForManual,
    isStoringManual, setIsStoringManual
  } = useAttendanceValidationState();

  const debouncedSearch = useDebounce(searchQuery, 400);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Validasi Presensi & Lembur");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Permission checks — company uses validate-attendances:* permissions
  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("validate-attendances:read");
  const canValidate = isSuperAdmin || hasPermission("validate-attendances:update");

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [attendanceData, setAttendanceData] = useState<{ data: Attendance[] }>({ data: [] });
  const [yesterdayAttendanceData, setYesterdayAttendanceData] = useState<{ data: Attendance[] }>({ data: [] });
  const [allocations, setAllocations] = useState<InternshipPlacement[]>([]);
  const [isAttendanceLoading, setIsAttendanceLoading] = useState(true);
  const [isAllocationsLoading, setIsAllocationsLoading] = useState(true);

  // 1. Fetch Allocations (Active Students)
  const fetchAllocations = async () => {
    if (authLoading) return;
    try {
      setIsAllocationsLoading(true);
      const res = await placementService.getAllocations({
        status: "Active", per_page: DEFAULT_PAGE_SIZE
      });
      setAllocations(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAllocationsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllocations();
  }, [authLoading]);

  // 2. Fetch Attendances for selected date & yesterday date
  const fetchAttendances = async () => {
    if (authLoading) return;
    try {
      setIsAttendanceLoading(true);

      const d = new Date(selectedDate);
      d.setDate(d.getDate() - 1);
      const yesterdayDateStr = d.toISOString().split("T")[0];

      const [todayRes, yesterdayRes] = await Promise.all([
        attendanceService.getAttendances({
          start_date: selectedDate,
          end_date: selectedDate,
          per_page: DEFAULT_PAGE_SIZE
        }),
        attendanceService.getAttendances({
          start_date: yesterdayDateStr,
          end_date: yesterdayDateStr,
          per_page: DEFAULT_PAGE_SIZE
        }).catch(() => ({ data: { data: [] } }))
      ]);

      const data = todayRes.data?.data || [];
      const yesterdayData = yesterdayRes.data?.data || [];
      setAttendanceData({ data });
      setYesterdayAttendanceData({ data: yesterdayData });
    } catch (err) {
      console.error(err);
    } finally {
      setIsAttendanceLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendances();
  }, [selectedDate, authLoading]);

  const attendances: Attendance[] = attendanceData.data || [];
  const yesterdayAttendances: Attendance[] = yesterdayAttendanceData.data || [];

  // Client-side merging allocations & attendances
  const mergedData = useMemo<MergedAttendanceItem[]>(() => {
    // 1. Map all placements to see if they have checked in today
    const list: MergedAttendanceItem[] = allocations.map((alloc: InternshipPlacement) => {
      const att = attendances.find((a: Attendance) => {
        const aPlacementId = a.internship_placement_id || a.internshipPlacement?.id;
        const aStudentId = a.student_id || a.internshipPlacement?.student_id;
        return (
          (aPlacementId && Number(aPlacementId) === Number(alloc.id)) ||
          (aStudentId && Number(aStudentId) === Number(alloc.student_id))
        );
      });

      const yesterdayAtt = yesterdayAttendances.find((a: Attendance) => {
        const aPlacementId = a.internship_placement_id || a.internshipPlacement?.id;
        const aStudentId = a.student_id || a.internshipPlacement?.student_id;
        const matchesPlacement = (
          (aPlacementId && Number(aPlacementId) === Number(alloc.id)) ||
          (aStudentId && Number(aStudentId) === Number(alloc.student_id))
        );
        
        const attRec = a as unknown as Record<string, unknown>;
        const checkedIn = !!(a.check_in_at || attRec.check_in_time);
        const notCheckedOut = !a.check_out_at && !attRec.check_out_time;

        return matchesPlacement && checkedIn && notCheckedOut;
      });

      return {
        id: alloc.id,
        placement: alloc,
        student: alloc.student,
        attendance: att || null,
        yesterdayAttendance: yesterdayAtt || null
      };
    });

    // 2. Append any attendance entries that didn't match the allocations list
    attendances.forEach((att: Attendance) => {
      const alreadyInList = list.some((item: MergedAttendanceItem) => 
        item.attendance?.id === att.id || 
        Number(item.student?.id) === Number(att.student_id) ||
        Number(item.student?.id) === Number(att.internshipPlacement?.student_id)
      );
      if (!alreadyInList) {
        list.push({
          id: att.internship_placement_id || att.id,
          placement: att.internshipPlacement || null,
          student: att.internshipPlacement?.student || att.student || null,
          attendance: att
        });
      }
    });

    // 3. Client-side Search Filtering
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase().trim();
      return list.filter((item: MergedAttendanceItem) => 
        item.student?.full_name?.toLowerCase().includes(q) ||
        item.student?.user?.full_name?.toLowerCase().includes(q) ||
        item.student?.student_number?.includes(q)
      );
    }
    return list;
  }, [allocations, attendances, debouncedSearch]);

  // Client-side pagination
  const paginatedMergedData = useMemo<MergedAttendanceItem[]>(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return mergedData.slice(start, start + itemsPerPage);
  }, [mergedData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(mergedData.length / itemsPerPage);

  const handleOpenVerify = (attendance: Attendance) => {
    setSelectedAttendance(attendance);
    setVerificationStatus(attendance.verification_status || "Approved");
    setIsOvertime(!!attendance.is_overtime);
    setNotes(attendance.notes ?? "");
    setIsVerifyModalOpen(true);
  };

  const [isSubmitPending, setIsSubmitPending] = useState(false);
  const isSubmitPendingRef = useRef(false);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitPendingRef.current || !selectedAttendance) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    try {
      await attendanceService.verifyAttendance(selectedAttendance.id, {
        verification_status: verificationStatus,
        notes: notes.trim() || undefined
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

  const handleForceCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitPendingRef.current || !selectedAttendance) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    try {
      await attendanceService.forceCheckout(selectedAttendance.id, {
        notes: notes.trim() || undefined
      });
      
      toast.success(`Berhasil mengisi waktu checkout siswa pukul ${forceCheckoutTime}.`);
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

  // Open manual attendance modal for specific row student
  const handleOpenManualAbsen = (student: Student) => {
    setSelectedStudentForManual(student);
    setIsManualAbsenOpen(true);
  };

  const handleManualAbsenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStoringManual || !selectedStudentForManual) return;

    setIsStoringManual(true);
    try {
      await attendanceService.manualCheckin({
        student_id: selectedStudentForManual.id,
        date: selectedDate
      });
      toast.success(`Kehadiran manual untuk ${selectedStudentForManual.user?.full_name || selectedStudentForManual.full_name || "Siswa"} berhasil disimpan dan disetujui otomatis.`);
      setIsManualAbsenOpen(false);
      setSelectedStudentForManual(null);
      fetchAttendances();
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr.response?.data?.message || axiosErr.message || "Gagal menyimpan absensi manual.";
      toast.error(errMsg);
    } finally {
      setIsStoringManual(false);
    }
  };

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return "-";
    try {
      const parts = timeStr.split("T");
      if (parts.length > 1) {
        return parts[1].substring(0, 5);
      }
      return timeStr.substring(0, 5);
    } catch {
      return timeStr;
    }
  };

  const getStatusBadge = (attendance: Attendance | null) => {
    if (!attendance) {
      return (
        <Badge variant="neutral">Belum Absen</Badge>
      );
    }

    const { attendance_status: status, verification_status: verification } = attendance;

    if (verification === "Rejected") {
      return (
        <Badge variant="danger">Ditolak</Badge>
      );
    }
    if (verification === "Pending") {
      return (
        <Badge variant="warning">Menunggu Validasi</Badge>
      );
    }
    
    switch (status) {
      case "Present":
        return (
        <Badge variant="success">Hadir</Badge>
        );
      case "Late":
        return (
        <Badge variant="warning">Terlambat</Badge>
        );
      case "Leave":
        return (
        <Badge variant="neutral">Izin / Sakit</Badge>
        );
      default:
        return (
        <Badge variant="neutral">{status}</Badge>
        );
    }
  };

  const showLoading = isAttendanceLoading || isAllocationsLoading;

  
  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 w-full animate-in fade-in duration-200">


      <PageHeader
        title="Validasi Presensi & Lembur Siswa"
        subtitle="Tinjau absensi harian, verifikasi WFH/lapangan, dan setujui lembur siswa cabang secara langsung."
        icon={UserCheck}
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
              setCurrentPage(1);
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
        {showLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}
        <div className={`overflow-x-auto transition duration-250 ${showLoading ? "blur-[1.5px]" : ""}`}>
          <AttendanceTableComponent
            items={paginatedMergedData}
            isLoading={showLoading}
            canValidate={canValidate}
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            onOpenVerify={handleOpenVerify}
            onOpenForceCheckout={handleOpenForceCheckout}
            onOpenManualAbsen={handleOpenManualAbsen}
          />
        </div>

        <TablePagination
          current_page={currentPage}
          last_page={totalPages || 1}
          total={mergedData.length}
          per_page={itemsPerPage}
          dataCount={paginatedMergedData.length}
          onPageChange={setCurrentPage}
          onPerPageChange={setItemsPerPage}
          isLoading={showLoading}
        />
      </div>

      {/* ========================================================
          ABSENSI VALIDATION MODAL
         ======================================================== */}
      <AttendanceVerifyModal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        onSubmit={handleVerifySubmit}
        selectedAttendance={selectedAttendance}
        verificationStatus={verificationStatus}
        setVerificationStatus={setVerificationStatus}
        isOvertime={isOvertime}
        setIsOvertime={setIsOvertime}
        notes={notes}
        setNotes={setNotes}
        isPending={isSubmitPending}
      />

      {/* ========================================================
          FORCE CHECK-OUT MODAL
         ======================================================== */}
      <ForceCheckoutModal
        isOpen={isForceCheckoutOpen}
        onClose={() => setIsForceCheckoutOpen(false)}
        onSubmit={handleForceCheckoutSubmit}
        selectedAttendance={selectedAttendance}
        forceCheckoutTime={forceCheckoutTime}
        setForceCheckoutTime={setForceCheckoutTime}
        notes={notes}
        setNotes={setNotes}
        isPending={isSubmitPending}
      />

      {/* ========================================================
          ABSEN MANUAL MODAL (HP RUSAK)
         ======================================================== */}
      <ManualAttendanceModal
        isOpen={isManualAbsenOpen}
        onClose={() => setIsManualAbsenOpen(false)}
        onSubmit={handleManualAbsenSubmit}
        selectedStudentForManual={selectedStudentForManual}
        selectedDate={selectedDate}
        isStoringManual={isStoringManual}
      />
    </div>
    </PermissionGate>
  );
}
