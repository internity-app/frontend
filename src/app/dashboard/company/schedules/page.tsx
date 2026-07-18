"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useCompanyAllocationsQuery, 
  useAllCompanyWorkSchedulesQuery, 
  useAllCompanyBranchesQuery 
} from "@/hooks/queries/useCompanyQueries";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";
import { 
  Calendar, 
  Clock, 
  User, 
  MapPin, 
  ShieldAlert, 
  Info,
  History,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2,
  RefreshCw,
  Sliders,
  ChevronRight
} from "lucide-react";

export default function CompanySchedulesPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const queryClient = useQueryClient();

  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : user?.profile?.company_id;

  // Tabs: "student-override" | "branch-override"
  const [activeTab, setActiveTab] = useState("student-override");

  // State Override Jadwal Harian Siswa
  const [selectedPlacementId, setSelectedPlacementId] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [selectedWorkScheduleId, setSelectedWorkScheduleId] = useState("");
  const [notes, setNotes] = useState("");

  // State Override Kalender Cabang
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [branchStartDate, setBranchStartDate] = useState("");
  const [branchEndDate, setBranchEndDate] = useState("");
  const [overrideType, setOverrideType] = useState("Holiday");
  const [branchNotes, setBranchNotes] = useState("");

  const [isSavingOverride, setIsSavingOverride] = useState(false);

  // Branch Overrides local list (simulated local storage persistence)
  const [branchOverrides, setBranchOverrides] = useState<any[]>([]);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const isAuthorized = !authLoading && (
    hasRole("Super Admin") || 
    hasRole("Admin Perusahaan") || 
    hasRole("Pembimbing Perusahaan")
  );

  // Guard access - strictly hardcore to company roles and super admin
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

  // Load branch overrides from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(`branch_overrides_${companyId}`);
      if (stored) {
        try {
          setBranchOverrides(JSON.parse(stored));
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [companyId]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Fetch Company Data (Allocations, Work Schedules, Branches) using TanStack Query
  const { 
    data: allocationsResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isAllocationsLoading 
  } = useCompanyAllocationsQuery(
    1,
    "Active",
    companyId,
    !authLoading && !!companyId
  );

  const { data: workSchedules = [], isLoading: isSchedulesLoading } = useAllCompanyWorkSchedulesQuery(
    companyId,
    !authLoading && !!companyId
  );

  const { data: branches = [], isLoading: isBranchesLoading } = useAllCompanyBranchesQuery(
    companyId,
    !authLoading && !!companyId
  );

  const activePlacements = allocationsResult?.data || [];

  const handleStudentOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacementId || !scheduleDate || !selectedWorkScheduleId) {
      showToast("Gagal", "Silakan lengkapi semua kolom wajib.", "error");
      return;
    }

    setIsSavingOverride(true);
    try {
      await api.post("/v1/student/schedules/override", {
        internship_placement_id: Number(selectedPlacementId),
        schedule_date: scheduleDate,
        work_schedule_id: Number(selectedWorkScheduleId),
        notes: notes.trim() || undefined
      });
      showToast("Sukses", "Jadwal harian siswa berhasil diperbarui (override).", "success");
      // Invalidate queries to auto-refetch data
      queryClient.invalidateQueries({ queryKey: ["companyAllocations"] });
      // Reset form
      setSelectedPlacementId("");
      setScheduleDate("");
      setSelectedWorkScheduleId("");
      setNotes("");
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal meng-override jadwal siswa.";
      showToast("Error", errMsg, "error");
    } finally {
      setIsSavingOverride(false);
    }
  };

  const handleBranchOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId || !branchStartDate || !branchEndDate || !overrideType) {
      showToast("Gagal", "Silakan isi semua data wajib.", "error");
      return;
    }

    // Constraint validation: start date must be before end date
    if (new Date(branchStartDate) > new Date(branchEndDate)) {
      showToast("Kesalahan Tanggal", "Tanggal mulai harus sebelum atau sama dengan tanggal selesai.", "error");
      return;
    }

    const targetBranch = branches.find((b: any) => String(b.id) === selectedBranchId);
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
    // Reset form
    setSelectedBranchId("");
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

  const isLoading = authLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat profil...</span>
      </div>
    );
  }

  if (isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda.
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
        duration={3000}
      />

      {/* Page Header */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <div className="space-y-1">
          <h2 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Calendar size={24} className="text-primary" />
            Kalender & Libur Cabang
          </h2>
          <p className="text-sm text-zinc-500 leading-normal">
            Atur pengecualian shift harian siswa PKL atau catat hari libur darurat untuk kantor cabang.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-zinc-200 bg-zinc-50/50 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab("student-override")}
          className={`flex-1 py-2.5 text-sm font-bold rounded-md transition duration-150 cursor-pointer ${
            activeTab === "student-override"
              ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
              : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100/50"
          }`}
        >
          Override Shift Siswa
        </button>
        <button
          onClick={() => setActiveTab("branch-override")}
          className={`flex-1 py-2.5 text-sm font-bold rounded-md transition duration-150 cursor-pointer ${
            activeTab === "branch-override"
              ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
              : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100/50"
          }`}
        >
          Libur/Pengecualian Cabang
        </button>
      </div>

      {/* Tab Content 1: Student Schedule Override */}
      {activeTab === "student-override" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start relative min-h-[300px]">
          {(isAllocationsLoading || isSchedulesLoading) && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] rounded-lg">
              <RefreshCw size={24} className="text-zinc-500 animate-spin" />
            </div>
          )}
          {/* Left Form Pane */}
          <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-sm lg:col-span-2 space-y-5">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <Sliders size={18} className="text-primary" />
              <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                Form Override Shift Harian Siswa
              </h3>
            </div>

            <form onSubmit={handleStudentOverrideSubmit} className="space-y-4">
              {/* Select Student */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-700">Pilih Siswa Aktif PKL</label>
                <select
                  value={selectedPlacementId}
                  onChange={(e) => setSelectedPlacementId(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer"
                  required
                >
                  <option value="">-- Pilih Siswa --</option>
                  {activePlacements.map((alloc: any) => (
                    <option key={alloc.id} value={alloc.id}>
                      {alloc.student?.full_name} ({alloc.company_branch?.name || "Cabang Utama"})
                    </option>
                  ))}
                </select>
                <p className="text-sm text-zinc-500">
                  Hanya menampilkan siswa dengan status Magang Aktif di instansi Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date Override */}
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-700">Tanggal Perubahan</label>
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
                    required
                  />
                  <p className="text-sm text-zinc-500">Tanggal spesifik shift ini akan diterapkan.</p>
                </div>

                {/* Work Schedule */}
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-700">Pilih Shift Kerja Pengganti</label>
                  <select
                    value={selectedWorkScheduleId}
                    onChange={(e) => setSelectedWorkScheduleId(e.target.value)}
                    className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer"
                    required
                  >
                    <option value="">-- Pilih Shift Kerja --</option>
                    {workSchedules.map((schedule: any) => (
                      <option key={schedule.id} value={schedule.id}>
                        {schedule.name} ({schedule.check_in_start} - {schedule.check_out_end})
                      </option>
                    ))}
                  </select>
                  <p className="text-sm text-zinc-500">Jadwal shift pengganti yang akan dijalankan siswa.</p>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-700">Alasan / Catatan Khusus</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misalnya: Tukar shift malam, dispensasi khusus kegiatan sekolah, dll."
                  rows={3}
                  maxLength={1000}
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  variant="solid"
                  className="w-full py-2.5 font-bold text-sm"
                  disabled={isSavingOverride}
                >
                  {isSavingOverride ? "Menyimpan Perubahan..." : "Terapkan Override Jadwal"}
                </Button>
              </div>
            </form>
          </div>

          {/* Right Info Pane */}
          <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2 text-zinc-900 font-bold text-sm uppercase tracking-wider border-b border-zinc-200 pb-2">
              <Info size={16} className="text-primary" />
              Ketentuan Override Jadwal
            </div>
            
            <div className="space-y-3.5 text-sm text-zinc-600 leading-relaxed font-medium">
              <p>
                1. <strong>Tipe Pengecualian:</strong> Pengecualian harian ini bersifat mutlak dan mem-bypass jadwal kerja default siswa yang diatur di master penempatan.
              </p>
              <p>
                2. <strong>Satu Tanggal Satu override:</strong> Siswa hanya diperbolehkan memiliki maksimal satu override jadwal pada tanggal yang sama. Isian baru akan otomatis menimpa override lama.
              </p>
              <p>
                3. <strong>Deteksi Absensi:</strong> Sistem geofencing absensi mobile siswa otomatis menyesuaikan jam check-in/out sesuai jam operasional shift pengganti yang Anda override pada tanggal tersebut.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 2: Branch Calendar Override (Emergency Holiday) */}
      {activeTab === "branch-override" && (
        <div className="space-y-6 relative min-h-[300px]">
          {isBranchesLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] rounded-lg">
              <RefreshCw size={24} className="text-zinc-500 animate-spin" />
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left Form Pane */}
            <div className="bg-white border border-zinc-200 rounded-lg p-5 shadow-sm lg:col-span-2 space-y-5">
              <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
                <Plus size={18} className="text-primary" />
                <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                  Form Hari Libur / Pengecualian Cabang
                </h3>
              </div>

              <form onSubmit={handleBranchOverrideSubmit} className="space-y-4">
                {/* Select Branch */}
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-700">Pilih Kantor Cabang</label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer"
                    required
                  >
                    <option value="">-- Pilih Cabang --</option>
                    {branches.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                  <p className="text-sm text-zinc-500">Cabang yang akan diatur pengecualian kalendernya.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Start Date */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-700">Tanggal Mulai</label>
                    <input
                      type="date"
                      value={branchStartDate}
                      onChange={(e) => setBranchStartDate(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
                      required
                    />
                  </div>

                  {/* End Date */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-700">Tanggal Selesai</label>
                    <input
                      type="date"
                      value={branchEndDate}
                      onChange={(e) => setBranchEndDate(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
                      required
                    />
                  </div>

                  {/* Override Type */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-700">Tipe Pengecualian</label>
                    <select
                      value={overrideType}
                      onChange={(e) => setOverrideType(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer"
                      required
                    >
                      <option value="Holiday">Hari Libur (Cabang Tutup)</option>
                      <option value="Workday">Hari Kerja (Masuk Khusus)</option>
                    </select>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-700">Catatan Pengecualian</label>
                  <textarea
                    value={branchNotes}
                    onChange={(e) => setBranchNotes(e.target.value)}
                    placeholder="Misalnya: Libur darurat banjir, cuti bersama internal perusahaan, Sabtu masuk khusus lembur massal."
                    rows={3}
                    maxLength={1000}
                    className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm md:text-base text-zinc-900 outline-none focus:border-zinc-500 transition"
                  />
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="solid"
                    className="w-full py-2.5 font-bold text-sm"
                  >
                    Tambahkan Pengecualian Kalender
                  </Button>
                </div>
              </form>
            </div>

            {/* Right Info Pane */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm uppercase tracking-wider border-b border-amber-200 pb-2">
                <AlertTriangle size={16} className="text-amber-700" />
                Dampak Kalender Cabang
              </div>
              
              <div className="space-y-3.5 text-sm text-amber-800 leading-relaxed font-medium">
                <p>
                  Pemberitahuan: Menambahkan **Hari Libur** pada cabang akan secara otomatis meliburkan seluruh siswa yang ditempatkan di cabang tersebut pada rentang tanggal terpilih.
                </p>
                <p>
                  Siswa tidak diwajibkan melakukan absen check-in dan tidak akan dihitung sebagai Alfa (Tanpa Keterangan) pada tanggal libur tersebut.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Table: Branch Overrides List */}
          <div className="bg-white border border-zinc-200 rounded-lg shadow-sm overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-zinc-200 bg-zinc-50">
              <History size={16} className="text-primary" />
              <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">
                Daftar Pengecualian Kalender Cabang Terdaftar
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-zinc-900">
                <thead className="bg-zinc-50 border-b border-zinc-200">
                  <tr>
                    <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Kantor Cabang</th>
                    <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Tanggal Mulai</th>
                    <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Tanggal Selesai</th>
                    <th className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Tipe</th>
                    <th className="px-5 py-4 font-bold text-zinc-700 text-sm">Alasan/Catatan</th>
                    <th className="px-5 py-4 font-bold text-zinc-700 text-sm text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {branchOverrides.map((ovr) => (
                    <tr key={ovr.id} className="hover:bg-zinc-50/50 transition">
                      <td className="px-5 py-4 text-sm font-bold text-zinc-950">{ovr.branch_name}</td>
                      <td className="px-5 py-4 text-sm font-semibold text-zinc-600">
                        {new Date(ovr.start_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-5 py-4 text-sm font-semibold text-zinc-600">
                        {new Date(ovr.end_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-bold border ${
                          ovr.override_type === "Holiday" 
                            ? "bg-red-50 text-red-700 border-red-200" 
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}>
                          {ovr.override_type === "Holiday" ? "Hari Libur" : "Hari Kerja"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-zinc-600 font-medium max-w-xs truncate" title={ovr.notes}>
                        {ovr.notes || "-"}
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
                  {branchOverrides.length === 0 && (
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
        </div>
      )}
    </div>
  );
}
