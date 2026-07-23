"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { ArrowLeft, Save, Clock, ShieldAlert } from "lucide-react";

export default function CreateShiftPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const isSuperAdmin = hasRole("Super Admin");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Form states
  const [branchId, setBranchId] = useState("");
  const [name, setName] = useState("");
  const [checkInStart, setCheckInStart] = useState("07:00");
  const [checkInEnd, setCheckInEnd] = useState("09:00");
  const [checkOutStart, setCheckOutStart] = useState("16:00");
  const [checkOutEnd, setCheckOutEnd] = useState("19:00");
  const [lateAfter, setLateAfter] = useState("08:15");
  const [isActive, setIsActive] = useState(true);

  // Active days state
  const [days, setDays] = useState({
    is_monday: true,
    is_tuesday: true,
    is_wednesday: true,
    is_thursday: true,
    is_friday: true,
    is_saturday: false,
    is_sunday: false,
  });

  const [branches, setBranches] = useState<any[]>([]);
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const canRead = hasRole("Super Admin") || hasPermission("work-schedules:read");
  const canCreate = hasRole("Super Admin") || hasPermission("work-schedules:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("work-schedules:update");
  const canDelete = hasRole("Super Admin") || hasPermission("work-schedules:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canCreate) {
      router.push("/dashboard");
    }
  }, [authLoading, canCreate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Shift Kerja > Tambah Shift");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch branches
  useEffect(() => {
    if (authLoading || !companyId) return;
    let isMounted = true;

    const fetchBranches = async () => {
      try {
        const res = await api.get("/v1/company/branches", { params: { per_page: 10, company_id: companyId } });
        const list = res.data?.data || res.data || [];
        if (isMounted) {
          setBranches(list);
          if (list.length > 0 && !branchId) {
            setBranchId(list[0].id.toString());
          }
        }
      } catch (err) {
      isSavingRef.current = false;
      setIsSaving(false);
        console.error(err);
      }
    };

    fetchBranches();
    return () => { isMounted = false; };
  }, [companyId, authLoading]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const handleDayChange = (dayKey: string, checked: boolean) => {
    setDays((prev) => ({ ...prev, [dayKey]: checked }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!name.trim()) {
      showToast("Validasi Gagal", "Nama shift kerja wajib diisi.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!branchId) {
      showToast("Validasi Gagal", "Pilihan kantor cabang wajib diisi.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    // Jam Mulai vs Jam Selesai Validations
    if (checkInStart >= checkInEnd) {
      showToast("Validasi Waktu", "Jam mulai check-in harus sebelum jam selesai check-in.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (checkOutStart >= checkOutEnd) {
      showToast("Validasi Waktu", "Jam mulai check-out harus sebelum jam selesai check-out.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    // Toleransi keterlambatan validation
    if (lateAfter < checkInStart || lateAfter > checkInEnd) {
      showToast("Validasi Waktu", "Batas toleransi keterlambatan harus berada di dalam jendela waktu check-in.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        company_branch_id: Number(branchId),
        name: name.trim(),
        check_in_start: checkInStart,
        check_in_end: checkInEnd,
        check_out_start: checkOutStart,
        check_out_end: checkOutEnd,
        late_after: lateAfter,
        is_active: isActive,
        ...days
      };

      const res = await api.post("/v1/company/work-schedules", payload);
      const newShift = res.data?.data || res.data;

      if (typeof window !== "undefined") {
        sessionStorage.setItem("alert_message_success", `Pola shift kerja '${newShift.name || name}' berhasil ditambahkan.`);
      }
      
      router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts");
    } catch (err: any) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal menambahkan shift kerja:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors
        ? Object.values(validationErrors).flat().join("\n")
        : (err.response?.data?.message || "Terjadi kesalahan saat menambahkan shift kerja.");
      showToast("Gagal Menyimpan", errorText, "error");
    }
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // 1. Guard for Company Users who are not linked to a company
  if (isCompanyUser && !companyId) {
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

  // 2. Guard for School Management users who access without company_id
  if (isSchoolManagement && !companyId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
        <ShieldAlert size={24} className="text-red-600 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <h3 className="text-base font-bold text-red-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
          <p className="text-sm text-red-700 leading-relaxed">
            Halaman ini membutuhkan ID Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
          </p>
          <div className="pt-2">
            <button
              onClick={() => router.push("/dashboard/companies")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition cursor-pointer"
            >
              Kembali ke Kelola Perusahaan
            </button>
          </div>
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

      {/* Back button */}
      <div>
        <button
          onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts")}
          className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 hover:text-zinc-950 transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar Shift Kerja
        </button>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm w-full">
        <div className="border-b border-zinc-100 pb-3 flex items-center gap-2 mb-6">
          <Clock size={18} className="text-zinc-700" />
          <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Formulir Pendaftaran Shift Kerja
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            
            <div className="space-y-1.5 w-full">
              <label htmlFor="branchId" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Kantor Cabang
              </label>
              <select
                id="branchId"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-3.5 pr-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500 focus:bg-white"
                required
              >
                <option value="">-- Pilih Kantor Cabang --</option>
                {branches.map((b: any) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <Input
              label="Nama Shift Kerja"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Shift Pagi / Siang / Full Time"
              required
            />

            <Input
              label="Jam Mulai Check-in"
              id="checkInStart"
              type="time"
              value={checkInStart}
              onChange={(e) => setCheckInStart(e.target.value)}
              required
            />

            <Input
              label="Jam Selesai Check-in"
              id="checkInEnd"
              type="time"
              value={checkInEnd}
              onChange={(e) => setCheckInEnd(e.target.value)}
              required
            />

            <Input
              label="Jam Mulai Check-out"
              id="checkOutStart"
              type="time"
              value={checkOutStart}
              onChange={(e) => setCheckOutStart(e.target.value)}
              required
            />

            <Input
              label="Jam Selesai Check-out"
              id="checkOutEnd"
              type="time"
              value={checkOutEnd}
              onChange={(e) => setCheckOutEnd(e.target.value)}
              required
            />

            <Input
              label="Toleransi Telat (Batas Check-in Normal)"
              id="lateAfter"
              type="time"
              value={lateAfter}
              onChange={(e) => setLateAfter(e.target.value)}
              required
            />

            {/* Active Status Checkbox */}
            <div className="flex items-center gap-2 pt-6">
              <input
                id="isActive"
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
              />
              <label htmlFor="isActive" className="text-sm font-semibold uppercase tracking-wider text-zinc-600 cursor-pointer">
                Aktifkan Pola Shift Ini
              </label>
            </div>

            {/* Active Days Checkboxes */}
            <div className="sm:col-span-2 border-t border-zinc-200 pt-5 space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Hari Kerja Aktif
              </label>
              
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
                {[
                  { label: "Senin", key: "is_monday" },
                  { label: "Selasa", key: "is_tuesday" },
                  { label: "Rabu", key: "is_wednesday" },
                  { label: "Kamis", key: "is_thursday" },
                  { label: "Jumat", key: "is_friday" },
                  { label: "Sabtu", key: "is_saturday" },
                  { label: "Minggu", key: "is_sunday" },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2.5 p-2 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 transition cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={(days as any)[item.key]}
                      onChange={(e) => handleDayChange(item.key, e.target.checked)}
                      className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                    />
                    <span className="text-sm text-zinc-800 font-medium">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

          </div>

          <div className="border-t border-zinc-200 pt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              className="bg-primary hover:bg-primary-hover text-white flex items-center gap-1.5"
              disabled={isSaving}
              isLoading={isSaving}
            >
              <Save size={14} />
              Daftarkan Shift Kerja
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

