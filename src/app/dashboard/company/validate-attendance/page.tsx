"use client";

import React, { useEffect, useMemo, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { Student, Attendance, InternshipPlacement } from "@/types";
import Toast from "@/components/ui/Toast";
import SearchInput from "@/components/ui/SearchInput";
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

// Sub-components & Hooks imports
import { useAttendanceValidationState } from "./hooks/useAttendanceValidationState";
import AttendanceVerifyModal from "./components/AttendanceVerifyModal";
import ForceCheckoutModal from "./components/ForceCheckoutModal";
import ManualAttendanceModal from "./components/ManualAttendanceModal";

interface MergedAttendanceItem {
  id: number;
  placement: InternshipPlacement | null;
  student: Student | null;
  attendance: Attendance | null;
}

export default function ValidateAttendancePage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Custom State Hook
  const {
    selectedDate, setSelectedDate,
    searchQuery, setSearchQuery,
    currentPage, setCurrentPage,
    itemsPerPage,
    toast, setToast,
    showToast,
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

  // Auth Redirects
  useEffect(() => {
    if (!authLoading) {
      const isSuperAdmin = hasRole("Super Admin");
      const canRead = isSuperAdmin || hasPermission("validate-attendance:read") || hasPermission("validate-attendances:read") || hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
      const canValidate = isSuperAdmin || hasPermission("validate-attendance:update") || hasPermission("validate-attendance:create") || hasPermission("validate-attendances:update") || hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
      if (!canRead) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasRole, hasPermission, router]);

  // Resolve filters based on company role
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const userCompanyId = (user as any)?.company_id || (user as any)?.profile?.company_id || (user as any)?.companySupervisor?.company_id || null;

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [attendanceData, setAttendanceData] = useState<any>({ data: [] });
  const [allocations, setAllocations] = useState<InternshipPlacement[]>([]);
  const [isAttendanceLoading, setIsAttendanceLoading] = useState(true);
  const [isAllocationsLoading, setIsAllocationsLoading] = useState(true);

  // 1. Fetch Allocations (Active Students)
  const fetchAllocations = async () => {
    if (authLoading || !isCompanyUser || !userCompanyId) {
      setAllocations([]);
      setIsAllocationsLoading(false);
      return;
    }
    try {
      setIsAllocationsLoading(true);
      const res = await api.get("/v1/company/allocations", {
        params: { status: "Active", company_id: userCompanyId, per_page: 10 }
      });
      setAllocations(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAllocationsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllocations();
  }, [userCompanyId, authLoading, isCompanyUser]);

  // 2. Fetch Attendances for selected date
  const fetchAttendances = async () => {
    if (authLoading) return;
    try {
      setIsAttendanceLoading(true);
      const params: Record<string, unknown> = {
        start_date: selectedDate,
        end_date: selectedDate,
        per_page: 10
      };
      if (isCompanyUser && userCompanyId) {
        params.company_id = userCompanyId;
      }
      const res = await api.get("/v1/student/attendance", { params });
      
      const responseData = res.data?.data || res.data || {};
      const data = responseData.data || [];
      setAttendanceData({ data });
    } catch (err) {
      console.error(err);
    } finally {
      setIsAttendanceLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendances();
  }, [selectedDate, userCompanyId, authLoading, isCompanyUser]);

  const attendances: Attendance[] = attendanceData.data || [];

  // Client-side merging allocations & attendances
  const mergedData = useMemo<MergedAttendanceItem[]>(() => {
    // 1. Map all placements to see if they have checked in today
    const list: MergedAttendanceItem[] = allocations.map((alloc: InternshipPlacement) => {
      const att = attendances.find((a: Attendance) => 
        a.internship_placement_id === alloc.id || 
        a.internshipPlacement?.id === alloc.id ||
        (a.internshipPlacement && Number(a.internshipPlacement.student_id) === Number(alloc.student_id)) ||
        (a.student_id && Number(a.student_id) === Number(alloc.student_id))
      );

      return {
        id: alloc.id,
        placement: alloc,
        student: alloc.student,
        attendance: att || null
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
    setNotes(attendance.notes || "");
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
      await api.post(`/v1/student/attendance/${selectedAttendance.id}/verify`, {
        verification_status: verificationStatus,
        is_overtime: isOvertime,
        notes: notes.trim() || undefined
      });
      showToast("Kehadiran Diverifikasi", "Status absensi berhasil diperbarui.", "success");
      setIsVerifyModalOpen(false);
      setSelectedAttendance(null);
      fetchAttendances();
    } catch (err: any) {
      console.error(err);
      showToast("Gagal Memvalidasi", err.response?.data?.message || "Terjadi kesalahan saat memproses.", "error");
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
      await api.post(`/v1/student/attendance/${selectedAttendance.id}/verify`, {
        verification_status: "Approved",
        is_overtime: false,
        check_out_time: forceCheckoutTime,
        notes: notes.trim() || undefined
      });
      
      showToast(
        "Force Check-Out Berhasil",
        `Berhasil mengisi waktu checkout siswa pukul ${forceCheckoutTime}.`,
        "success"
      );
      setIsForceCheckoutOpen(false);
      setSelectedAttendance(null);
      fetchAttendances();
    } catch (err: any) {
      showToast("Gagal Memproses", err.response?.data?.message || "Terjadi kesalahan.", "error");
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
      await api.post("/v1/student/attendance/manual", {
        student_id: Number(selectedStudentForManual.id),
        date: selectedDate
      });
      showToast("Absensi Manual Berhasil", `Kehadiran manual untuk ${selectedStudentForManual.user?.full_name || "Siswa"} berhasil disimpan dan disetujui otomatis.`, "success");
      setIsManualAbsenOpen(false);
      setSelectedStudentForManual(null);
      fetchAttendances();
    } catch (err: any) {
      console.error(err);
      const errMsg = err.response?.data?.message || err.message || "Gagal menyimpan absensi manual.";
      showToast("Gagal Memproses", errMsg, "error");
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
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-bold text-zinc-500 uppercase tracking-wide">
          Belum Absen
        </span>
      );
    }

    const { attendance_status: status, verification_status: verification } = attendance;

    if (verification === "Rejected") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-xs font-bold text-red-700 uppercase tracking-wide">
          Ditolak
        </span>
      );
    }
    if (verification === "Pending") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-700 uppercase tracking-wide animate-pulse">
          Menunggu Validasi
        </span>
      );
    }
    
    switch (status) {
      case "Present":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700 uppercase tracking-wide">
            Hadir
          </span>
        );
      case "Late":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-600 uppercase tracking-wide">
            Terlambat
          </span>
        );
      case "Leave":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700 uppercase tracking-wide">
            Izin / Sakit
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-bold text-zinc-500 uppercase tracking-wide">
            {status}
          </span>
        );
    }
  };

  const showLoading = isAttendanceLoading || isAllocationsLoading;

  
  const companyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;

  if (!authLoading && isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={4000}
      />

      {/* Header section */}
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
          <UserCheck size={22} className="text-zinc-500 shrink-0" />
          Validasi Presensi & Lembur Siswa
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Tinjau absensi harian, verifikasi WFH/lapangan, dan setujui lembur siswa cabang secara langsung.
        </p>
      </div>

      {/* Filter and search panel */}
      <div className="flex flex-col md:flex-row gap-4 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="w-full md:w-48 space-y-1.5">
          <label htmlFor="date_picker" className="text-sm font-semibold text-zinc-700 block">Tanggal Peninjauan</label>
          <div className="relative">
            <input
              type="date"
              id="date_picker"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm md:text-base text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 cursor-pointer font-bold"
            />
          </div>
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Siswa</TableHead>
                <TableHead className="text-center">Jam Masuk</TableHead>
                <TableHead className="text-center">Jam Pulang</TableHead>
                <TableHead className="text-center">Lokasi</TableHead>
                <TableHead>Status Kehadiran</TableHead>
                <TableHead className="text-center">Lembur</TableHead>
                <TableHead className="text-right w-36">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedMergedData.length === 0 && !showLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-20 text-center text-zinc-400 italic text-sm md:text-base">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada data siswa untuk tanggal {selectedDate}.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedMergedData.map((item: MergedAttendanceItem, index: number) => {
                  const rowNumber = index + 1 + (currentPage - 1) * itemsPerPage;
                  const att = item.attendance;
                  const isCheckoutMissing = att && att.check_in_at && !att.check_out_at;

                  return (
                    <TableRow key={item.id} className={!att ? "bg-zinc-50/20" : ""}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <span className="font-bold text-zinc-950 block truncate max-w-45">
                            {item.student?.user?.full_name || item.student?.full_name || "Siswa"}
                          </span>
                          <span className="text-sm text-zinc-400 block font-mono">
                            {item.student?.student_number || "NIS"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-mono font-medium text-zinc-950">
                        {att ? formatTime(att.check_in_at) : "-"}
                      </TableCell>
                      <TableCell className="text-center font-mono font-medium text-zinc-950">
                        {att ? (
                          att.check_out_at ? (
                            formatTime(att.check_out_at)
                          ) : isCheckoutMissing ? (
                            <div className="flex items-center gap-1 justify-center text-red-600 font-bold bg-red-50 border border-red-200 rounded px-1.5 py-0.5 text-xs">
                              <AlertTriangle size={12} className="shrink-0" />
                              <span>Lupa Absen Pulang</span>
                            </div>
                          ) : (
                            "-"
                          )
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-zinc-700">
                        {att ? (att.attendance_location || "-") : "-"}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(att)}
                      </TableCell>
                      <TableCell className="text-center">
                        {att && att.is_overtime ? (
                          <span className="inline-flex items-center rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-sm font-bold text-amber-700 uppercase tracking-wide">
                            Lembur
                          </span>
                        ) : (
                          <span className="text-sm text-zinc-400 font-semibold">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right w-36">
                        <div className="flex justify-end items-center gap-1.5">
                          {att ? (
                            <>
                              {isCheckoutMissing && isCompanyUser && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenForceCheckout(att)}
                                  className="px-2 py-1 rounded text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 hover:border-red-400 transition cursor-pointer font-bold text-xs"
                                  title="Paksa Absen Pulang (Force Check-Out)"
                                >
                                  Force Out
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenVerify(att)}
                                className="px-2.5 py-1 rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition cursor-pointer font-bold text-xs"
                              >
                                Validasi
                              </button>
                            </>
                          ) : (
                            isCompanyUser && item.student && (
                              <button
                                type="button"
                                onClick={() => item.student && handleOpenManualAbsen(item.student)}
                                className="px-2.5 py-1 rounded border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition cursor-pointer font-bold text-xs flex items-center gap-1"
                              >
                                <Plus size={12} />
                                Absen Manual
                              </button>
                            )
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <TablePagination
            current_page={currentPage}
            last_page={totalPages}
            total={mergedData.length}
            per_page={itemsPerPage}
            dataCount={paginatedMergedData.length}
            onPageChange={setCurrentPage}
            isLoading={showLoading}
          />
        )}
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
  );
}
