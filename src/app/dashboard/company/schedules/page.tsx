"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import { companyService, placementService } from "@/services";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import AlertModal from "@/components/ui/AlertModal";
import PageHeader from "@/components/ui/PageHeader";
import { InternshipPlacement, CompanyBranch, WorkSchedule, PaginatedMeta, BranchOverride, StudentOverride, NationalHoliday } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import { Calendar as CalendarIcon, Plus, AlertTriangle, MapPin, Trash2, Edit2, ChevronLeft, ChevronRight, CalendarDays, FileText, ShieldAlert, CheckCircle2, UserSquare2, ArrowLeft } from "lucide-react";

// Sub-components & hooks imports
import { useScheduleOverrideState } from "./hooks/useScheduleOverrideState";
import BranchOverrideModal from "./components/BranchOverrideModal";
import StudentOverrideModal from "./components/StudentOverrideModal";

const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export default function CompanySchedulesPage() {
  const { hasPermission, hasRole, hasRoleType, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;
  const companyId = queryCompanyId ? Number(queryCompanyId) : undefined;

  // Utilize custom state hook
  const {
    selectedPlacementId, setSelectedPlacementId,
    selectedBranchId, setSelectedBranchId,
    activeTab, setActiveTab,
    isStudentModalOpen, setIsStudentModalOpen,
    isBranchModalOpen, setIsBranchModalOpen,
    deleteConfirmModal, setDeleteConfirmModal,
    scheduleDate, setScheduleDate,
    selectedWorkScheduleId, setSelectedWorkScheduleId,
    notes, setNotes,
    editingOverrideId, setEditingOverrideId,
    branchStartDate, setBranchStartDate,
    branchEndDate, setBranchEndDate,
    overrideType, setOverrideType,
    branchNotes, setBranchNotes,
    isSavingOverride, setIsSavingOverride,
    isDeletingOverride, setIsDeletingOverride,
    currentYear, setCurrentYear,
    currentMonth, setCurrentMonth,
    selectedDateStr, setSelectedDateStr,
    branchOverrides, setBranchOverrides,
    studentOverrides, setStudentOverrides,
    fetchBranchOverrides,
    nationalHolidays
  } = useScheduleOverrideState(companyId || undefined);

  const canRead = hasPermission("schedules-override:read");
  const canCreate = hasPermission("schedules-override:create");
  const canUpdate = hasPermission("schedules-override:update");
  const canDelete = hasPermission("schedules-override:delete");

  // Sync header title
  useEffect(() => {
    setHeaderTitle("Kalender & Libur Cabang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Manual Fetching States
  const [allocationsResult, setAllocationsResult] = useState<{ data: InternshipPlacement[]; pagination?: PaginatedMeta }>({ data: [] });
  const [branches, setBranches] = useState<CompanyBranch[]>([]);
  const [workSchedules, setWorkSchedules] = useState<WorkSchedule[]>([]);

  // 1. Fetch Placements & Branches
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchInitialData = async () => {
      try {
        const params: Record<string, unknown> = { page: 1, status: "Active" };
        const branchParams: Record<string, unknown> = {};
        if (companyId) {
          params.company_id = companyId;
          branchParams.company_id = companyId;
        }

        const [allocRes, branchesRes] = await Promise.all([
          placementService.getAllocations(params),
          companyService.getBranches(branchParams)
        ]);

        if (!isMounted) return;

        const allocData = allocRes.data?.data || [];
        const branchesData = branchesRes.data?.data || [];

        setAllocationsResult({
          data: allocData,
          pagination: allocRes.data?.meta || { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE }
        });
        setBranches(branchesData);
        if (branchesData.length > 0 && !selectedBranchId) {
          setSelectedBranchId(String(branchesData[0].id));
        }
      } catch (err) {
        console.error("Failed to fetch initial data:", err);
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
        const res = await companyService.getShifts({
          company_branch_id: Number(selectedBranchId)
        });
        if (isMounted) {
          setWorkSchedules(res.data?.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchWorkSchedules();
    return () => { isMounted = false; };
  }, [selectedBranchId]);

  const activePlacements = allocationsResult?.data || [];

  const selectedPlacement = useMemo(() => {
    return activePlacements.find((p: InternshipPlacement) => String(p.id) === selectedPlacementId);
  }, [activePlacements, selectedPlacementId]);

  // Lock branch view if student is selected
  useEffect(() => {
    if (selectedPlacement) {
      const branchId = selectedPlacement.company_branch_id || selectedPlacement.company_branch?.id;
      if (branchId) {
        setSelectedBranchId(String(branchId));
      }
    }
  }, [selectedPlacement, setSelectedBranchId]);

  const targetBranch = useMemo(() => {
    return branches.find((b: CompanyBranch) => String(b.id) === selectedBranchId);
  }, [branches, selectedBranchId]);

  // Submit student override
  const isSavingOverrideRef = useRef(false);
  const handleStudentOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingOverrideRef.current) return;
    isSavingOverrideRef.current = true;
    setIsSavingOverride(true);

    if (!selectedPlacementId || !scheduleDate || !selectedWorkScheduleId) {
      toast.error("Silakan lengkapi semua kolom wajib.");
      isSavingOverrideRef.current = false;
      setIsSavingOverride(false);
      return;
    }

    try {
      await companyService.updateShift(Number(selectedWorkScheduleId), {
        internship_placement_id: Number(selectedPlacementId),
        schedule_date: scheduleDate,
        notes: notes.trim() || undefined
      } as Parameters<typeof companyService.updateShift>[1]);

      const selectedSchedule = workSchedules.find((s: WorkSchedule) => String(s.id) === selectedWorkScheduleId);
      const studentName = selectedPlacement?.student?.full_name || "Siswa";

      const newOverride = {
        id: Date.now(),
        internship_placement_id: Number(selectedPlacementId),
        student_name: studentName,
        schedule_date: scheduleDate,
        schedule_name: selectedSchedule?.name || "Shift Pengganti",
        notes: notes.trim()
      };

      setStudentOverrides(prev => [newOverride, ...prev.filter(o => !(o.internship_placement_id === Number(selectedPlacementId) && o.schedule_date === scheduleDate))]);

      toast.success(`Jadwal harian siswa ${studentName} berhasil di-override.`);
      setIsStudentModalOpen(false);
      setScheduleDate("");
      setSelectedWorkScheduleId("");
      setNotes("");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Gagal meng-override jadwal siswa.");
    } finally {
      isSavingOverrideRef.current = false;
      setIsSavingOverride(false);
    }
  };

  // Open edit modal for branch override
  const openEditBranchModal = (ovr: BranchOverride) => {
    setEditingOverrideId(ovr.id);
    setSelectedBranchId(String(ovr.company_branch_id));
    setBranchStartDate(ovr.start_date ? ovr.start_date.split("T")[0] : "");
    setBranchEndDate(ovr.end_date ? ovr.end_date.split("T")[0] : "");
    setOverrideType(ovr.override_type ?? "Holiday");
    setBranchNotes(ovr.description ?? ovr.notes ?? "");
    setIsBranchModalOpen(true);
  };

  // Submit branch override to Backend REST API (Create or Update)
  const handleBranchOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingOverrideRef.current) return;
    isSavingOverrideRef.current = true;
    setIsSavingOverride(true);

    if (!selectedBranchId || !branchStartDate || !branchEndDate || !overrideType) {
      toast.error("Silakan isi semua data wajib.");
      isSavingOverrideRef.current = false;
      setIsSavingOverride(false);
      return;
    }

    if (new Date(branchStartDate) > new Date(branchEndDate)) {
      toast.error("Tanggal mulai harus sebelum atau sama dengan tanggal selesai.");
      isSavingOverrideRef.current = false;
      setIsSavingOverride(false);
      return;
    }

    try {
      const overridePayload = {
        company_branch_id: Number(selectedBranchId),
        start_date: branchStartDate,
        end_date: branchEndDate,
        override_type: overrideType,
        notes: branchNotes.trim() || undefined
      };

      if (editingOverrideId) {
        await companyService.updateBranchCalendarOverride(editingOverrideId, overridePayload);
        toast.success(`Pengecualian kalender cabang berhasil diperbarui.`);
      } else {
        await companyService.createBranchCalendarOverride(overridePayload);
        toast.success(`Pengecualian kalender cabang berhasil ditambahkan.`);
      }

      setIsBranchModalOpen(false);
      setEditingOverrideId(null);
      setBranchStartDate("");
      setBranchEndDate("");
      setOverrideType("Holiday");
      setBranchNotes("");
      fetchBranchOverrides();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Gagal menyimpan pengecualian kalender cabang.");
    } finally {
      isSavingOverrideRef.current = false;
      setIsSavingOverride(false);
    }
  };

  // Open delete confirmation modal
  const openDeleteConfirm = (id: number, branchName?: string, overrideType?: string) => {
    setDeleteConfirmModal({
      isOpen: true,
      id,
      branchName,
      overrideType
    });
  };

  // Execute branch override deletion via Backend API
  const confirmDeleteBranchOverride = async () => {
    if (!deleteConfirmModal.id) return;
    setIsDeletingOverride(true);
    try {
      await companyService.deleteBranchCalendarOverride(deleteConfirmModal.id);
      toast.success("Pengecualian kalender cabang berhasil dihapus.");
      setDeleteConfirmModal({ isOpen: false, id: null });
      fetchBranchOverrides();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Gagal menghapus pengecualian kalender cabang.");
    } finally {
      setIsDeletingOverride(false);
    }
  };

  // Calendar days computation
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();

  const calendarCells = useMemo(() => {
    const cells = [];
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      const date = new Date(currentYear, currentMonth - 1, day);
      const dateStr = date.toISOString().split("T")[0];
      cells.push({ day, isCurrentMonth: false, dateStr });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const monthStr = String(currentMonth + 1).padStart(2, "0");
      const dayStr = String(day).padStart(2, "0");
      const dateStr = `${currentYear}-${monthStr}-${dayStr}`;
      cells.push({ day, isCurrentMonth: true, dateStr });
    }

    const totalCells = cells.length;
    const remainingCells = 42 - totalCells;
    for (let day = 1; day <= remainingCells; day++) {
      const date = new Date(currentYear, currentMonth + 1, day);
      const dateStr = date.toISOString().split("T")[0];
      cells.push({ day, isCurrentMonth: false, dateStr });
    }

    return cells;
  }, [currentYear, currentMonth, daysInMonth, firstDayOfWeek]);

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

  interface DateStatus {
    isHoliday: boolean;
    statusLabel: string;
    statusType: string;
    branchOvr?: BranchOverride;
    studentOvr?: StudentOverride;
    isWeekend: boolean;
    dayName: string;
  }

  // Get date status following Backend HolidayService logic
  const getDateStatus = (dateStr: string): DateStatus => {
    const dateObj = new Date(dateStr);
    const dayOfWeek = dateObj.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // 1. Check Student Overrides (Highest priority in UI)
    const studentOvr = studentOverrides.find((o: StudentOverride) => 
      o.internship_placement_id === Number(selectedPlacementId) && 
      o.schedule_date === dateStr
    );

    if (studentOvr) {
      return {
        isHoliday: false,
        statusLabel: `Override Shift Siswa: ${studentOvr.schedule_name}`,
        statusType: "override",
        branchOvr: undefined,
        studentOvr,
        isWeekend,
        dayName: dateObj.toLocaleDateString("id-ID", { weekday: "long" })
      };
    }

    // 2. Check Branch Calendar Override
    const branchOvr = branchOverrides.find((o: BranchOverride) => {
      const matchesBranch = selectedBranchId ? (Number(o.company_branch_id) === Number(selectedBranchId)) : true;
      const startDate = o.start_date ? o.start_date.split("T")[0] : "";
      const endDate = o.end_date ? o.end_date.split("T")[0] : "";
      return matchesBranch && (dateStr >= startDate && dateStr <= endDate);
    });

    if (branchOvr) {
      const isHol = branchOvr.override_type === "Holiday";
      return {
        isHoliday: isHol,
        statusLabel: isHol ? `Libur Cabang: ${branchOvr.description || branchOvr.notes || "Cabang Tutup"}` : `Hari Kerja Khusus: ${branchOvr.description || branchOvr.notes || "Masuk Khusus"}`,
        statusType: isHol ? "holiday" : "work",
        branchOvr,
        studentOvr: undefined,
        isWeekend,
        dayName: dateObj.toLocaleDateString("id-ID", { weekday: "long" })
      };
    }

    // 3. Check Branch Holiday Policy + National Holidays
    const policy = targetBranch?.holiday_policy;
    if (policy && policy !== "NoHolidays") {
      const natHoliday = nationalHolidays.find((h: NationalHoliday) => {
        const hDate = h.holiday_date ? h.holiday_date.split("T")[0] : "";
        if (hDate !== dateStr) return false;
        if (policy === "NationalHolidaysOnly" && h.is_collective_leave) return false;
        return true;
      });

      if (natHoliday) {
        return {
          isHoliday: true,
          statusLabel: `Libur Nasional: ${natHoliday.name}`,
          statusType: "holiday",
          branchOvr: undefined,
          studentOvr: undefined,
          isWeekend,
          dayName: dateObj.toLocaleDateString("id-ID", { weekday: "long" })
        };
      }
    }

    // 4. Check Weekly Work Schedule
    const activeSchedule = workSchedules.find((s: WorkSchedule) => Number(s.company_branch_id) === Number(selectedBranchId)) || workSchedules[0];
    if (activeSchedule) {
      const dayNamesEnglish = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
      const dayEng = dayNamesEnglish[dayOfWeek];
      const field = `is_${dayEng}` as keyof WorkSchedule;
      if (activeSchedule[field] === false || activeSchedule[field] === 0 || activeSchedule[field] === "0") {
        return {
          isHoliday: true,
          statusLabel: `Hari Libur Mingguan (${dateObj.toLocaleDateString("id-ID", { weekday: "long" })})`,
          statusType: "holiday",
          branchOvr: undefined,
          studentOvr: undefined,
          isWeekend,
          dayName: dateObj.toLocaleDateString("id-ID", { weekday: "long" })
        };
      }
    } else if (isWeekend && (!policy || policy === "AllHolidays")) {
      // Fallback if no work schedule is assigned but policy allows weekend
      return {
        isHoliday: true,
        statusLabel: "Akhir Pekan (Libur Rutin)",
        statusType: "holiday",
        branchOvr: undefined,
        studentOvr: undefined,
        isWeekend,
        dayName: dateObj.toLocaleDateString("id-ID", { weekday: "long" })
      };
    }

    return {
      isHoliday: false,
      statusLabel: "Hari Kerja Normal",
      statusType: "normal",
      branchOvr: undefined,
      studentOvr: undefined,
      isWeekend,
      dayName: dateObj.toLocaleDateString("id-ID", { weekday: "long" })
    };
  };

  const selectedDateDetails = useMemo(() => {
    return getDateStatus(selectedDateStr);
  }, [selectedDateStr, targetBranch, branchOverrides, studentOverrides, selectedPlacementId, selectedBranchId]);

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="solid"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
    <div className="space-y-6 animate-in fade-in duration-200 w-full pb-12">
      {isSchoolManagement && (
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/companies")}
            className="flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            Kembali ke Daftar Perusahaan
          </Button>
        </div>
      )}

      {/* Alert Confirmation Modal for Delete */}
      <AlertModal
        isOpen={deleteConfirmModal.isOpen}
        onClose={() => setDeleteConfirmModal({ isOpen: false, id: null })}
        onConfirm={confirmDeleteBranchOverride}
        title="Hapus Pengecualian Kalender Cabang"
        message="Apakah Anda yakin ingin menghapus pengecualian kalender cabang ini? Tindakan ini tidak dapat dibatalkan."
        type="error"
        showCancel={true}
        confirmText="Hapus Pengecualian"
        cancelText="Batal"
        isLoading={isDeletingOverride}
      />

      {/* Header Halaman */}
      <PageHeader
        title="Kalender & Libur Cabang"
        subtitle="Atur pengecualian shift harian siswa PKL atau catat hari libur kantor cabang instansi."
        icon={CalendarIcon}
      />

      {/* Main Filter & Action Card */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-2">
            <Button
              variant={activeTab === "branch" ? "solid" : "outline"}
              size="sm"
              onClick={() => setActiveTab("branch")}
              className="flex items-center gap-1.5"
            >
              <MapPin size={14} />
              Kalender & Libur Cabang
            </Button>
            <Button
              variant={activeTab === "student" ? "solid" : "outline"}
              size="sm"
              onClick={() => setActiveTab("student")}
              className="flex items-center gap-1.5"
            >
              <UserSquare2 size={14} />
              Shift Individu Siswa
            </Button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {activeTab === "branch" && (
              <PermissionGate canAccess={canCreate}>
                <Button
                  variant="solid"
                  size="sm"
                  onClick={() => setIsBranchModalOpen(true)}
                  className="flex items-center gap-1.5 font-bold"
                >
                  <Plus size={14} />
                  + Atur Libur Cabang
                </Button>
              </PermissionGate>
            )}
            {activeTab === "student" && (
              <PermissionGate canAccess={canCreate}>
                <Button
                  variant="solid"
                  size="sm"
                  onClick={() => setIsStudentModalOpen(true)}
                  className="flex items-center gap-1.5 font-bold"
                >
                  <Plus size={14} />
                  + Atur Shift Individu
                </Button>
              </PermissionGate>
            )}
          </div>
        </div>

        {/* Filter Dropdowns based on Active Tab */}
        <div className="grid grid-cols-1 gap-4">
          {activeTab === "branch" && (
            <Select
              label="Filter Kantor Cabang"
              id="select_branch"
              value={selectedBranchId}
              onChange={(e) => {
                setSelectedBranchId(e.target.value);
                setSelectedPlacementId("");
              }}
              options={
                branches.length === 0
                  ? [{ value: "", label: "-- Tidak Ada Cabang Terdaftar --" }]
                  : branches.map((b: CompanyBranch) => ({
                      value: String(b.id),
                      label: `${b.name} (${b.holiday_policy === "AllHolidays" ? "Sabtu-Minggu Libur" : b.holiday_policy === "NationalHolidaysOnly" ? "Sabtu-Minggu Masuk" : "No Holiday"})`
                    }))
              }
            />
          )}

          {activeTab === "student" && (
            <div className="space-y-3">
              <Select
                label="Pilih Siswa (Wajib untuk melihat shift)"
                id="select_student"
                value={selectedPlacementId}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedPlacementId(val);
                  const p = activePlacements.find((x: InternshipPlacement) => String(x.id) === val);
                  if (p?.company_branch_id) {
                    setSelectedBranchId(String(p.company_branch_id));
                  }
                }}
                options={[
                  { value: "", label: "-- Ketik / Pilih Siswa PKL --" },
                  ...activePlacements.map((p: InternshipPlacement) => ({
                    value: String(p.id),
                    label: `${p.student?.full_name || "Siswa"} - ${p.student?.class?.major?.name || "Keahlian"}`
                  }))
                ]}
              />
              

            </div>
          )}
        </div>
      </div>

      {/* CALENDAR VIEW FOR EITHER TAB */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Calendar Left View */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-xs lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
            <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <CalendarDays size={18} className="text-zinc-500" />
              {monthNames[currentMonth]} {currentYear}
            </h3>
              <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-lg">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={prevMonth}
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={nextMonth}
                  title="Bulan Selanjutnya"
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>

            {/* Legend Indicators */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-bold pt-1 pb-2 border-b border-zinc-100">
              <span className="flex items-center gap-1.5 text-red-700">
                <span className="w-3 h-3 rounded bg-red-100 border border-red-300"></span>
                🔴 Libur Cabang / Nasional
              </span>
              <span className="flex items-center gap-1.5 text-emerald-700">
                <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300"></span>
                🟢 Hari Kerja Khusus
              </span>
              <span className="flex items-center gap-1.5 text-sky-700">
                <span className="w-3 h-3 rounded bg-sky-100 border border-sky-300"></span>
                🔵 Override Shift Siswa
              </span>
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
              {calendarCells.map((cell: { day: number, isCurrentMonth: boolean, dateStr: string }, index: number) => {
                const status = getDateStatus(cell.dateStr);
                const isSelected = cell.dateStr === selectedDateStr;
                
                let bgClass = "bg-white border border-zinc-200 text-zinc-950 hover:border-zinc-400";
                let badgeDot = null;

                if (!cell.isCurrentMonth) {
                  bgClass = "bg-zinc-50/50 text-zinc-300 border border-zinc-100 cursor-not-allowed pointer-events-none";
                }

                if (cell.isCurrentMonth) {
                  if (status.statusType === "holiday") {
                    bgClass = "bg-red-50/60 border border-red-200 text-red-700 hover:border-red-400 font-bold";
                    badgeDot = <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-red-600"></span>;
                  } else if (status.statusType === "work") {
                    bgClass = "bg-emerald-50/60 border border-emerald-200 text-emerald-700 hover:border-emerald-400 font-bold";
                    badgeDot = <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-emerald-600"></span>;
                  } else if (status.statusType === "override") {
                    bgClass = "bg-sky-50/80 border border-sky-300 text-sky-900 hover:border-sky-500 font-bold";
                    badgeDot = <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-sky-600"></span>;
                  }
                }

                if (isSelected && cell.isCurrentMonth) {
                  bgClass += " ring-2 ring-zinc-950 ring-offset-1 font-black";
                }

                return (
                  <button
                    key={index}
                    onClick={() => cell.isCurrentMonth && setSelectedDateStr(cell.dateStr)}
                    disabled={!cell.isCurrentMonth}
                    className={`relative flex flex-col items-center justify-between p-3 h-14 md:h-18 rounded-lg text-xs md:text-sm transition cursor-pointer select-none ${bgClass}`}
                  >
                    <span className="self-start">{cell.day}</span>
                    {badgeDot}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Details Right View */}
          <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-xs space-y-4">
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
                    <Badge variant={selectedDateDetails.isHoliday ? "danger" : "success"}>
                      {selectedDateDetails.isHoliday ? "Libur Cabang / Tutup" : "Masuk Kerja / PKL"}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Keterangan Status</span>
                  <p className="text-sm font-semibold text-zinc-800 leading-normal bg-zinc-50/50 p-3 rounded-lg border border-zinc-200">
                    {selectedDateDetails.statusLabel}
                  </p>
                </div>

                {selectedDateDetails.branchOvr && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-900 space-y-1">
                    <div className="font-bold flex items-center gap-1">
                      <AlertTriangle size={14} className="text-red-600" />
                      Pengecualian Cabang Berlaku
                    </div>
                    <div>Tipe: <span className="font-bold">{selectedDateDetails.branchOvr.override_type}</span></div>
                    <div>Catatan: {selectedDateDetails.branchOvr.description || selectedDateDetails.branchOvr.notes || "-"}</div>
                  </div>
                )}

                {selectedDateDetails.studentOvr && (
                  <div className="rounded-lg bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900 space-y-1">
                    <div className="font-bold flex items-center gap-1">
                      <CheckCircle2 size={14} className="text-sky-600" />
                      Override Shift Siswa
                    </div>
                    <div>Shift: {selectedDateDetails.studentOvr.schedule_name}</div>
                    <div>Catatan: {selectedDateDetails.studentOvr.notes || "-"}</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-10 text-sm text-zinc-400 italic font-semibold">
                Klik salah satu tanggal pada kalender.
              </div>
            )}
          </div>
        </div>

      {/* BRANCH TAB: TABLE LIST VIEW */}
      {activeTab === "branch" && (
        <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-xs space-y-4">
          <div className="border-b border-zinc-100 pb-3 flex justify-between items-center">
            <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2">
              <MapPin size={18} className="text-zinc-500" />
              Daftar Riwayat Pengecualian Kalender Cabang
            </h3>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Kantor Cabang</TableHead>
                  <TableHead className="text-center">Tanggal Mulai</TableHead>
                  <TableHead className="text-center">Tanggal Selesai</TableHead>
                  <TableHead>Tipe Pengecualian</TableHead>
                  <TableHead>Deskripsi / Catatan Alasan</TableHead>
                  {canDelete && <TableHead className="text-center">Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {branchOverrides.map((ovr: BranchOverride, idx: number) => {
                  const startDateStr = ovr.start_date ? ovr.start_date.split("T")[0] : "-";
                  const endDateStr = ovr.end_date ? ovr.end_date.split("T")[0] : "-";
                  const isHoliday = ovr.override_type === "Holiday";

                  return (
                    <TableRow key={ovr.id}>
                      <TableCell className="text-center font-mono font-medium text-zinc-400">{idx + 1}</TableCell>
                      <TableCell className="font-bold text-zinc-900">
                        {ovr.branch_name || ovr.company_branch?.name || `Cabang #${ovr.company_branch_id}`}
                      </TableCell>
                      <TableCell className="text-center font-mono text-xs">{startDateStr}</TableCell>
                      <TableCell className="text-center font-mono text-xs">{endDateStr}</TableCell>
                      <TableCell>
                        <Badge variant={isHoliday ? "danger" : "success"}>
                          {isHoliday ? "Hari Libur (Tutup)" : "Hari Kerja Khusus"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-zinc-600">
                        {ovr.description || ovr.notes || "-"}
                      </TableCell>
                      {(canUpdate || canDelete) && (
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {canUpdate && (
                              <Button
                                variant="outline"
                                size="icon-sm"
                                onClick={() => openEditBranchModal(ovr)}
                                title="Edit Pengecualian"
                              >
                                <Edit2 size={14} className="text-zinc-600" />
                              </Button>
                            )}
                            {canDelete && (
                              <Button
                                variant="danger"
                                size="icon-sm"
                                onClick={() => openDeleteConfirm(ovr.id, ovr.branch_name, ovr.override_type)}
                                title="Hapus Pengecualian"
                              >
                                <Trash2 size={14} />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
                {branchOverrides.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={canDelete ? 7 : 6} className="text-center py-10 text-sm text-zinc-500 font-semibold">
                      Belum ada pengecualian kalender cabang yang tersimpan di server.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {branchOverrides.length > 0 && (
            <TablePagination
              current_page={1}
              last_page={1}
              total={branchOverrides.length}
              per_page={DEFAULT_PAGE_SIZE}
              dataCount={branchOverrides.length}
              onPageChange={() => {}}
            />
          )}
        </div>
      )}

      {/* STUDENT SHIFT OVERRIDE MODAL */}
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

      {/* BRANCH OVERRIDE MODAL */}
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
        isSubmitting={isSavingOverride}
      />
    </div>
    </PermissionGate>
  );
}
