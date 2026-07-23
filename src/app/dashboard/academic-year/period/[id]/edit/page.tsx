"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";
import { Save, ArrowLeft, RefreshCw, Clock } from "lucide-react";

export default function EditPeriodPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const periodId = params.id as string;

  // Form States
  const [academicYearId, setAcademicYearId] = useState("");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(false);
  
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  // Check write access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("academic-years:create");
      if (!allowed) {
        router.push("/dashboard/academic-year");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Periode & Tahun Ajaran > Edit Periode");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [targetPeriod, setTargetPeriod] = useState<any>(null);
  const [isYearsLoading, setIsYearsLoading] = useState(true);
  const [isPeriodLoading, setIsPeriodLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !periodId) return;
    let isMounted = true;
    const fetchData = async () => {
      try {
        setIsYearsLoading(true);
        setIsPeriodLoading(true);
        const [yearsRes, periodRes] = await Promise.all([
          api.get("/v1/school/academic-years", { params: { per_page: 10 } }),
          api.get(`/v1/school/internship-periods/${periodId}`)
        ]);

        if (!isMounted) return;

        setAcademicYears(yearsRes.data?.data || []);
        const resolvedPeriod = periodRes.data || null;
        setTargetPeriod(resolvedPeriod);
        if (resolvedPeriod) {
          setAcademicYearId(String(resolvedPeriod.academic_year?.id || ""));
          setName(resolvedPeriod.name || "");
          setStartDate(resolvedPeriod.start_date || "");
          setEndDate(resolvedPeriod.end_date || "");
          setIsActive(!!resolvedPeriod.is_active);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsYearsLoading(false);
          setIsPeriodLoading(false);
        }
      }
    };
    fetchData();
    return () => { isMounted = false; };
  }, [periodId, authLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!academicYearId) {
      showToast("Tahun Ajaran Wajib", "Silakan pilih tahun ajaran.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!name.trim()) {
      showToast("Nama Wajib", "Silakan masukkan nama periode PKL.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!startDate) {
      showToast("Tanggal Mulai Wajib", "Silakan pilih tanggal mulai.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!endDate) {
      showToast("Tanggal Selesai Wajib", "Silakan pilih tanggal selesai.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    // Client-side date order validation
    if (new Date(startDate) >= new Date(endDate)) {
      showToast("Rentang Tanggal Salah", "Tanggal Mulai harus sebelum Tanggal Selesai.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      const payload = {
        academic_year_id: parseInt(academicYearId),
        name: name.trim(),
        start_date: startDate,
        end_date: endDate,
        is_active: isActive
      };

      await api.put(`/v1/school/internship-periods/${periodId}`, payload);
      
      sessionStorage.setItem("alert_message_success", `Periode '${name}' berhasil disimpan.`);
      router.push("/dashboard/academic-year");
    } catch (err: any) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal memperbarui periode PKL:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");

      // Reset guard HANYA jika gagal, agar user dapat mencoba submit kembali
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const isLoading = isYearsLoading || isPeriodLoading;

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

      {/* Header bar */}
      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/academic-year")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
          title="Kembali ke Setup"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Clock size={20} className="text-zinc-500" />
            Edit Periode PKL #{periodId}
          </h2>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Perbarui data tahapan pelaksanaan PKL siswa.
          </p>
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5">
          
          <Select
            label="Tahun Ajaran"
            required
            id="period_year"
            value={academicYearId}
            onChange={(e) => setAcademicYearId(e.target.value)}
            options={[
              { value: "", label: "Pilih Tahun Ajaran" },
              ...academicYears.map((y: any) => ({ value: String(y.id), label: y.name }))
            ]}
          />

          <Input
            label="Nama Periode PKL"
            required
            id="period_name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Tahap I (Januari - Juni 2025)"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Tanggal Mulai"
              required
              type="date"
              id="period_start"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <Input
              label="Tanggal Selesai"
              required
              type="date"
              id="period_end"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 pt-2">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                id="period_is_active"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-900 cursor-pointer accent-zinc-900"
              />
              <label htmlFor="period_is_active" className="text-sm font-semibold text-zinc-700 cursor-pointer select-none">
                Setel Sebagai Aktif
              </label>
            </div>
            <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
              * Menyetel ini sebagai aktif akan otomatis menonaktifkan periode aktif lainnya saat ini di database.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-4 border-t border-zinc-100 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/academic-year")}
            >
              Batal
            </Button>
            
            <Button
              type="submit"
              variant="solid"
              disabled={isSaving}
              isLoading={isSaving}
              className="flex justify-center items-center gap-1.5"
            >
              <Save size={14} />
              Simpan Perubahan
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
