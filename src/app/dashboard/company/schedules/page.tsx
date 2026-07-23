"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { Calendar as CalendarIcon, 
  Plus, 
  AlertTriangle,
  MapPin,
  User,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CalendarDays,
  FileText,
  Sliders, ShieldAlert } from "lucide-react";

// Sub-components & hooks imports
import { useScheduleOverrideState } from "./hooks/useScheduleOverrideState";
import BranchOverrideModal from "./components/BranchOverrideModal";
import StudentOverrideModal from "./components/StudentOverrideModal";

const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export default function CompanySchedulesPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Utilize our newly structured custom state hook
  const {
    selectedPlacementId, setSelectedPlacementId,
    selectedBranchId, setSelectedBranchId,
    isStudentModalOpen, setIsStudentModalOpen,
    isBranchModalOpen, setIsBranchModalOpen,
    scheduleDate, setScheduleDate,
    selectedWorkScheduleId, setSelectedWorkScheduleId,
    notes, setNotes,
    branchStartDate, setBranchStartDate,
    branchEndDate, setBranchEndDate,
    overrideType, setOverrideType,
    branchNotes, setBranchNotes,
    isSavingOverride, setIsSavingOverride,
    currentYear, setCurrentYear,
    currentMonth, setCurrentMonth,
    selectedDateStr, setSelectedDateStr,
    branchOverrides, setBranchOverrides,
    studentOverrides, setStudentOverrides,
    toast, setToast,
    showToast
  } = useScheduleOverrideState(companyId);

  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("schedules-override:read");
  const canCreate = isSuperAdmin || hasPermission("schedules-override:create");
  const canUpdate = isSuperAdmin || hasPermission("schedules-override:update");
  const canDelete = isSuperAdmin || hasPermission("schedules-override:delete");
  const isAuthorized = !authLoading && canRead;

  // Guard access
  useEffect(() => {
    if (!authLoading && !isAuthorized) {
      router.push("/dashboard");
    }
  }, [authLoading, isAuthorized, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kalender & Libur Cabang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allocationsResult, setAllocationsResult] = useState<any>({ data: [] });
  const [branches, setBranches] = useState<any[]>([]);
  const [workSchedules, setWorkSchedules] = useState<any[]>([]);
  const [nationalHolidays, setNationalHolidays] = useState<any[]>([]);

  // 1. Fetch Placements & Branches
  useEffect(() => {
    if (authLoading || !companyId) return;
    let isMounted = true;

    const fetchInitialData = async () => {
      try {
        const [allocRes, branchesRes] = await Promise.all([
          api.get("/v1/company/allocations", { params: { page: 1, status: "Active", company_id: companyId } }),
          api.get("/v1/company/branches", { params: { per_page: 10, company_id: companyId } })
        ]);

        if (!isMounted) return;

        setAllocationsResult({
          data: allocRes.data?.data?.data || allocRes.data?.data || []
        });
        setBranches(branchesRes.data?.data || branchesRes.data || []);
      } catch (err) {
        console.error(err);
      }
    };

    fetchInitialData();
    return () => { isMounted = false; };
  }, [companyId, authLoading]);

  // 2. Fetch Work Schedules when selectedBranchId changes
  useEffect(() => {
    if (!selectedBranchId) {
      setWorkSchedules([]);
      return;
    }
    let isMounted = true;

    const fetchWorkSchedules = async () => {
      try {
        const res = await api.get("/v1/company/work-schedules", {
          params: { per_page: 10, company_branch_id: Number(selectedBranchId) }
        });
        if (isMounted) {
          setWorkSchedules(res.data?.data || res.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchWorkSchedules();
    return () => { isMounted = false; };
  }, [selectedBranchId]);

  // 3. Fetch National Holidays when currentYear changes
  useEffect(() => {
    let isMounted = true;
    const fetchHolidays = async () => {
      try {
        const res = await fetch(`https://tanggalmerah.upset.dev/api/holidays?year=${currentYear}`);
        const data = await res.json();
        if (isMounted) {
          setNationalHolidays(data.success ? data.data : []);
        }
      } catch (e) {
        console.error("Gagal memuat libur nasional:", e);
      }
    };

    fetchHolidays();
    return () => { isMounted = false; };
  }, [currentYear]);

  const activePlacements = allocationsResult?.data || [];

  const selectedPlacement = useMemo(() => {
    return activePlacements.find((p: any) => String(p.id) === selectedPlacementId);
  }, [activePlacements, selectedPlacementId]);

  // Automatically lock branch view if student is selected
  useEffect(() => {
    if (selectedPlacement) {
      const branchId = selectedPlacement.company_branch_id || selectedPlacement.company_branch?.id;
      if (branchId) {
        setSelectedBranchId(String(branchId));
      }
    }
  }, [selectedPlacement, setSelectedBranchId]);

  const targetBranch = useMemo(() => {
    return branches.find((b: any) => String(b.id) === selectedBranchId);
  }, [branches, selectedBranchId]);

  const holidayMap = useMemo(() => {
    const map = new Map<string, any>();
    nationalHolidays.forEach((h: any) => {
      map.set(h.date, h);
    });
    return map;
  }, [nationalHolidays]);

  // Submit student override to backend and local storage cache
  const isSavingOverrideRef = useRef(false);

  const handleStudentOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingOverrideRef.current) return;
    isSavingOverrideRef.current = true;
    setIsSavingOverride(true);

    if (!selectedPlacementId || !scheduleDate || !selectedWorkScheduleId) {
      showToast("Gagal", "Silakan lengkapi semua kolom wajib.", "error");
      isSavingOverrideRef.current = false;
      setIsSavingOverride(false);
      return;
    }

    try {
      await api.post("/v1/student/schedules/override", {
        internship_placement_id: Number(selectedPlacementId),
        schedule_date: scheduleDate,
        work_schedule_id: Number(selectedWorkScheduleId),
        notes: notes.trim() || undefined
      });

      const selectedSchedule = workSchedules.find((s: any) => String(s.id) === selectedWorkScheduleId);
      const studentName = selectedPlacement?.student?.full_name || "Siswa";

      // Save to local cache
      const newOverride = {
        id: Date.now(),
        internship_placement_id: Number(selectedPlacementId),
        student_name: studentName,
        schedule_date: scheduleDate,
        schedule_name: selectedSchedule?.name || "Shift Pengganti",
        notes: notes.trim()
      };

      const updated = [newOverride, ...studentOverrides.filter(o => !(o.internship_placement_id === Number(selectedPlacementId) && o.schedule_date === scheduleDate))];
      setStudentOverrides(updated);
      if (typeof window !== "undefined") {
        localStorage.setItem(`student_overrides_${companyId}`, JSON.stringify(updated));
      }

      showToast("Sukses", `Jadwal harian siswa ${studentName} berhasil di-override.`, "success");
      setIsStudentModalOpen(false);
      setScheduleDate("");
      setSelectedWorkScheduleId("");
      setNotes("");
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal meng-override jadwal siswa.";
      showToast("Error", errMsg, "error");
    } finally {
      isSavingOverrideRef.current = false;
      setIsSavingOverride(false);
    }
  };

  // Submit branch override to local storage cache
  const handleBranchOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId || !branchStartDate || !branchEndDate || !overrideType) {
      showToast("Gagal", "Silakan isi semua data wajib.", "error");
      return;
    }

    if (new Date(branchStartDate) > new Date(branchEndDate)) {
      showToast("Kesalahan Tanggal", "Tanggal mulai harus sebelum atau sama dengan tanggal selesai.", "error");
      return;
    }

    const newOverride = {
      id: Date.now(),
      company_branch_id: Number(selectedBranchId),
      branch_name: targetBranch?.name || "Cabang Utama",
      start_date: branchStartDate,
      end_date: branchEndDate,
      override_type: overrideType,
      notes: branchNotes.trim()
    };

    const updated = [newOverride, ...branchOverrides];
    setBranchOverrides(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`branch_overrides_${companyId}`, JSON.stringify(updated));
    }

    showToast("Sukses", `Pengecualian kalender cabang (${overrideType === "Holiday" ? "Libur" : "Kerja"}) berhasil ditambahkan.`, "success");
    setIsBranchModalOpen(false);
    setBranchStartDate("");
    setBranchEndDate("");
    setOverrideType("Holiday");
    setBranchNotes("");
  };

  const handleDeleteBranchOverride = (id: number) => {
    const updated = branchOverrides.filter(o => o.id !== id);
    setBranchOverrides(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`branch_overrides_${companyId}`, JSON.stringify(updated));
    }
    showToast("Dihapus", "Pengecualian kalender cabang telah dihapus.", "info");
  };

  // Calendar Day Generation
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const totalDaysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const cells: any[] = [];

    // Prev Month Days (padding)
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = totalDaysInPrevMonth - i;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      cells.push({
        day,
        month: prevMonth,
        year: prevYear,
        isCurrentMonth: false,
        dateStr: `${prevYear}-${String(prevMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      });
    }

    // Current Month Days
    for (let i = 1; i <= totalDaysInMonth; i++) {
      cells.push({
        day: i,
        month: currentMonth,
        year: currentYear,
        isCurrentMonth: true,
        dateStr: `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`
      });
    }

    // Next Month Days (padding)
    const remainingCells = 42 - cells.length;
    for (let i = 1; i <= remainingCells; i++) {
      const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      cells.push({
        day: i,
        month: nextMonth,
        year: nextYear,
        isCurrentMonth: false,
        dateStr: `${nextYear}-${String(nextMonth + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`
      });
    }

    return cells;
  }, [currentYear, currentMonth]);

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const getDateStatus = (dateStr: string) => {
    if (!dateStr) return null;
    const dateObj = new Date(dateStr);
    const dayOfWeek = dateObj.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Check holiday policy of target branch
    let isHoliday = false;
    let statusLabel = "Masuk Kerja / PKL Normal";
    let statusType = "normal";

    const policy = targetBranch?.holiday_policy || "AllHolidays";

    if (policy === "AllHolidays") {
      if (isWeekend) {
        isHoliday = true;
        statusLabel = "Libur Akhir Pekan (Sabtu/Minggu)";
        statusType = "weekend";
      }
    }

    // Check National Holidays
    const nationalHoliday = holidayMap.get(dateStr);
    if (nationalHoliday) {
      if (policy !== "NoHolidays") {
        isHoliday = true;
        statusLabel = `Libur Nasional: ${nationalHoliday.name}`;
        statusType = "holiday";
      }
    }

    // Check branch overrides (local storage cache)
    const branchOvr = branchOverrides.find(o => 
      o.company_branch_id === Number(selectedBranchId) && 
      (dateStr >= o.start_date && dateStr <= o.end_date)
    );

    // Check student overrides (local storage cache)
    const studentOvr = studentOverrides.find(o => 
      o.internship_placement_id === Number(selectedPlacementId) && 
      o.schedule_date === dateStr
    );

    if (branchOvr) {
      if (branchOvr.override_type === "Holiday") {
        isHoliday = true;
        statusLabel = `Libur Cabang: ${branchOvr.notes || "Cuti Bersama"}`;
        statusType = "holiday";
      } else {
        isHoliday = false;
        statusLabel = `Kerja Cabang: ${branchOvr.notes || "Masuk Khusus"}`;
        statusType = "work";
      }
    }

    if (studentOvr) {
      isHoliday = false;
      statusLabel = `Override Shift: ${studentOvr.schedule_name}`;
      statusType = "override";
    }

    return {
      isHoliday,
      statusLabel,
      statusType,
      nationalHoliday,
      branchOvr,
      studentOvr,
      isWeekend,
      dayName: dateObj.toLocaleDateString("id-ID", { weekday: "long" })
    };
  };

  const selectedDateDetails = useMemo(() => {
    return getDateStatus(selectedDateStr);
  }, [selectedDateStr, holidayMap, targetBranch, branchOverrides, studentOverrides, selectedPlacementId]);

  if (authLoading) {
    
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan") || hasRole("Admin Pembimbing Perusahaan");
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
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <Sparkles size={28} className="text-zinc-400 animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat profil...</span>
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
        duration={3000}
      />

      {/* Page Header */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h2 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <CalendarIcon size={24} className="text-zinc-700" />
            Kalender & Libur Cabang
          </h2>
          <p className="text-sm text-zinc-500 leading-normal">
            Atur pengecualian shift harian siswa PKL atau catat hari libur kantor cabang.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsBranchModalOpen(true)}
            className="px-4 py-2 border border-zinc-200 text-zinc-700 hover:bg-zinc-50 font-bold rounded-lg text-sm transition cursor-pointer flex items-center gap-1.5"
          >
            <AlertTriangle size={15} />
            Atur Libur Cabang
          </button>
          <button
            onClick={() => setIsStudentModalOpen(true)}
            className="px-4 py-2 bg-zinc-950 text-white hover:bg-zinc-800 font-bold rounded-lg text-sm transition cursor-pointer flex items-center gap-1.5"
          >
            <Plus size={15} />
            Override Shift Siswa
          </button>
        </div>
      </div>

      {/* Select Filter Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <div className="space-y-1.5">
          <label className="text-sm font-bold text-zinc-700 flex items-center gap-1.5">
            <MapPin size={15} className="text-zinc-500" />
            Pilih Kantor Cabang Peninjauan
          </label>
          <select
            value={selectedBranchId}
            onChange={(e) => {
              setSelectedBranchId(e.target.value);
              setSelectedPlacementId(""); // Clear student locks
            }}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
          >
            <option value="">-- Pilih Cabang --</option>
            {branches.map((b: any) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.holiday_policy === "AllHolidays" ? "Sabtu-Minggu Libur" : b.holiday_policy === "NationalHolidaysOnly" ? "Sabtu-Minggu Masuk" : "No Holiday"})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-bold text-zinc-700 flex items-center gap-1.5">
            <User size={15} className="text-zinc-500" />
            Tinjau Kalender Spesifik Siswa (Opsional)
          </label>
          <select
            value={selectedPlacementId}
            onChange={(e) => setSelectedPlacementId(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
          >
            <option value="">-- Pilih Siswa --</option>
            {activePlacements.map((alloc: any) => (
              <option key={alloc.id} value={alloc.id}>
                {alloc.student?.full_name} ({alloc.company_branch?.name || "Cabang"})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Interactive Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Calendar Left View */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
            <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <CalendarDays size={18} className="text-zinc-500" />
              {monthNames[currentMonth]} {currentYear}
            </h3>

            <div className="flex items-center border border-zinc-200 rounded-lg p-0.5 bg-zinc-50">
              <button
                onClick={prevMonth}
                className="p-1.5 text-zinc-500 hover:text-zinc-950 hover:bg-white rounded transition cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={nextMonth}
                className="p-1.5 text-zinc-500 hover:text-zinc-950 hover:bg-white rounded transition cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-zinc-400 uppercase tracking-wider">
            <div>Min</div>
            <div>Sen</div>
            <div>Sel</div>
            <div>Rab</div>
            <div>Kam</div>
            <div>Jum</div>
            <div>Sab</div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell: any, index: number) => {
              const status = getDateStatus(cell.dateStr);
              const isSelected = cell.dateStr === selectedDateStr;
              
              let bgClass = "bg-white border border-zinc-200 text-zinc-950 hover:border-zinc-400";
              let badge = null;

              if (!cell.isCurrentMonth) {
                bgClass = "bg-zinc-50/50 text-zinc-300 border border-zinc-100 cursor-not-allowed pointer-events-none";
              }

              if (status?.isHoliday && cell.isCurrentMonth) {
                bgClass = "bg-red-50/50 border border-red-200 text-red-700 hover:border-red-400";
                badge = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-red-600"></span>;
              }

              if (status?.statusType === "override" && cell.isCurrentMonth) {
                bgClass = "bg-zinc-900 border border-zinc-900 text-white hover:bg-zinc-800";
                badge = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-yellow-400"></span>;
              }

              if (isSelected && cell.isCurrentMonth) {
                bgClass = "bg-zinc-100 border-2 border-zinc-950 text-zinc-950 shadow-xs font-black scale-102";
              }

              return (
                <button
                  key={index}
                  onClick={() => cell.isCurrentMonth && setSelectedDateStr(cell.dateStr)}
                  disabled={!cell.isCurrentMonth}
                  className={`relative flex flex-col items-center justify-between p-3 h-14 md:h-18 rounded-lg font-semibold text-xs md:text-sm transition cursor-pointer select-none ${bgClass}`}
                >
                  <span className="self-start">{cell.day}</span>
                  {badge}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Details Right View */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="border-b border-zinc-100 pb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2">
              <FileText size={18} className="text-zinc-500" />
              Detail Hari Terpilih
            </h3>
            <span className="text-xs text-zinc-400 font-mono font-bold uppercase">
              {selectedDateStr}
            </span>
          </div>

          {selectedDateDetails ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-4 space-y-2 leading-relaxed">
                <div className="text-xs font-bold text-zinc-400 uppercase tracking-wide">Hari & Status</div>
                <div className="text-base font-bold text-zinc-900">
                  {selectedDateDetails.dayName}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                    selectedDateDetails.isHoliday 
                      ? "bg-red-50 border border-red-200 text-red-700" 
                      : "bg-emerald-50 border border-emerald-200 text-emerald-700"
                  }`}>
                    {selectedDateDetails.isHoliday ? "Libur" : "Masuk Kerja / PKL"}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Keterangan Kalender</span>
                <p className="text-sm font-semibold text-zinc-800 leading-normal bg-zinc-50/50 p-3 rounded-lg border border-zinc-200">
                  {selectedDateDetails.statusLabel}
                </p>
              </div>

              {selectedDateDetails.branchOvr && (
                <div className="rounded-lg bg-amber-50/50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <AlertTriangle size={13} />
                    Pengecualian Cabang Berlaku
                  </div>
                  <div>Catatan: {selectedDateDetails.branchOvr.notes || "-"}</div>
                </div>
              )}

              {selectedDateDetails.studentOvr && (
                <div className="rounded-lg bg-zinc-950 border border-zinc-900 p-3 text-xs text-white space-y-1 animate-in fade-in">
                  <div className="font-bold flex items-center gap-1">
                    <Sliders size={13} className="text-yellow-400" />
                    Override Shift Siswa Terpilih
                  </div>
                  <div>Shift: {selectedDateDetails.studentOvr.schedule_name}</div>
                  <div>Catatan: {selectedDateDetails.studentOvr.notes || "-"}</div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-10 text-sm text-zinc-400 italic font-semibold">
              Pilihlah salah satu tanggal aktif pada kalender.
            </div>
          )}
        </div>
      </div>

      {/* Pengecualian Cabang Table View */}
      {selectedBranchId && (
        <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-sm space-y-4">
          <div className="border-b border-zinc-100 pb-3 flex justify-between items-center">
            <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2">
              <MapPin size={18} className="text-zinc-500" />
              Daftar Hari Libur / Pengecualian Cabang ({targetBranch?.name || "Cabang Utama"})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  <th className="px-5 py-3">No</th>
                  <th className="px-5 py-3">Nama Pengecualian / Catatan</th>
                  <th className="px-5 py-3 text-center">Tanggal Mulai</th>
                  <th className="px-5 py-3 text-center">Tanggal Selesai</th>
                  <th className="px-5 py-3">Tipe</th>
                  <th className="px-5 py-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm font-semibold text-zinc-700">
                {branchOverrides.filter(o => o.company_branch_id === Number(selectedBranchId)).map((ovr: any, idx: number) => (
                  <tr key={ovr.id} className="hover:bg-zinc-50/50">
                    <td className="px-5 py-4 w-12 font-mono font-medium text-zinc-400">{idx + 1}</td>
                    <td className="px-5 py-4 text-zinc-900 font-bold">{ovr.notes || "Pengecualian Khusus"}</td>
                    <td className="px-5 py-4 text-center font-mono">{ovr.start_date}</td>
                    <td className="px-5 py-4 text-center font-mono">{ovr.end_date}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                        ovr.override_type === "Holiday" 
                          ? "bg-red-50 border border-red-200 text-red-700" 
                          : "bg-emerald-50 border border-emerald-200 text-emerald-700"
                      }`}>
                        {ovr.override_type === "Holiday" ? "Libur" : "Masuk"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => handleDeleteBranchOverride(ovr.id)}
                        className="text-red-600 hover:text-red-800 transition p-1.5 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {branchOverrides.filter(o => o.company_branch_id === Number(selectedBranchId)).length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-sm text-zinc-500 font-semibold">
                      Belum ada pengecualian kalender cabang yang ditambahkan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================
          STUDENT SHIFT OVERRIDE MODAL
         ======================================================== */}
      <StudentOverrideModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSubmit={handleStudentOverrideSubmit}
        selectedPlacementId={selectedPlacementId}
        setSelectedPlacementId={setSelectedPlacementId}
        activePlacements={activePlacements}
        selectedPlacement={selectedPlacement}
        scheduleDate={scheduleDate}
        setScheduleDate={setScheduleDate}
        selectedWorkScheduleId={selectedWorkScheduleId}
        setSelectedWorkScheduleId={setSelectedWorkScheduleId}
        workSchedules={workSchedules}
        notes={notes}
        setNotes={setNotes}
        isSavingOverride={isSavingOverride}
      />

      {/* ========================================================
          BRANCH OVERRIDE (LIBUR CABANG) MODAL
         ======================================================== */}
      <BranchOverrideModal
        isOpen={isBranchModalOpen}
        onClose={() => setIsBranchModalOpen(false)}
        onSubmit={handleBranchOverrideSubmit}
        selectedBranchId={selectedBranchId}
        setSelectedBranchId={setSelectedBranchId}
        branches={branches}
        targetBranch={targetBranch}
        branchStartDate={branchStartDate}
        setBranchStartDate={setBranchStartDate}
        branchEndDate={branchEndDate}
        setBranchEndDate={setBranchEndDate}
        overrideType={overrideType}
        setOverrideType={setOverrideType}
        branchNotes={branchNotes}
        setBranchNotes={setBranchNotes}
      />
    </div>
  );
}
