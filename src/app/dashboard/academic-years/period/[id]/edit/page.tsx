"use client";

import React, { useEffect, useState, useRef } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useParams } from "next/navigation";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Checkbox from "@/components/ui/Checkbox";
import { Save, RefreshCw, Clock } from "lucide-react";
import { AcademicYear, InternshipPeriod } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function EditPeriodPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const canRead = hasRole("Super Admin") || hasPermission("academic-years:read");
  const canUpdate = hasRole("Super Admin") || hasPermission("academic-years:update");
  const periodId = params.id as string;

  // Form States
  const [academicYearId, setAcademicYearId] = useState("");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(false);
  
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  // Set page header title
  useEffect(() => {
    setHeaderTitle("Periode & Tahun Ajaran > Edit Periode");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [targetPeriod, setTargetPeriod] = useState<InternshipPeriod | null>(null);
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
          academicService.getAcademicYears(),
          academicService.getInternshipPeriodById(periodId)
        ]);

        if (!isMounted) return;

        setAcademicYears(yearsRes.data?.data || []);
        const resolvedPeriod = (periodRes.data?.data || periodRes.data || null) as InternshipPeriod | null;
        setTargetPeriod(resolvedPeriod);
        if (resolvedPeriod) {
          const yearId = resolvedPeriod.academic_year_id ?? resolvedPeriod.academic_year?.id;
          setAcademicYearId(yearId ? String(yearId) : "");
          setName(resolvedPeriod.name ?? "");
          setStartDate(resolvedPeriod.start_date ?? "");
          setEndDate(resolvedPeriod.end_date ?? "");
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
      toast.error("Silakan pilih tahun ajaran.", "Tahun Ajaran Wajib");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!name.trim()) {
      toast.error("Silakan masukkan nama periode PKL.", "Nama Wajib");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!startDate) {
      toast.error("Silakan pilih tanggal mulai.", "Tanggal Mulai Wajib");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }
    if (!endDate) {
      toast.error("Silakan pilih tanggal selesai.", "Tanggal Selesai Wajib");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    // Client-side date order validation
    if (new Date(startDate) >= new Date(endDate)) {
      toast.error("Tanggal Mulai harus sebelum Tanggal Selesai.", "Rentang Tanggal Salah");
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

      await academicService.updateInternshipPeriod(periodId, payload);
      
      sessionStorage.setItem("alert_message_success", `Periode '${name}' berhasil disimpan.`);
      router.push("/dashboard/academic-years");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal memperbarui periode PKL:", err);
      toast.error(getErrorMessage(err), "Gagal Menyimpan");

      // Reset guard HANYA jika gagal, agar user dapat mencoba submit kembali
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const isLoading = isYearsLoading || isPeriodLoading;

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/academic-years">
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
      <SubpageHeader
        title={`Edit Periode PKL #${periodId}`}
        subtitle="Perbarui data tahapan pelaksanaan PKL siswa."
        backUrl="/dashboard/academic-years"
        icon={Clock}
      />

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
              ...academicYears.map((y) => ({ value: String(y.id), label: y.name }))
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
            <Checkbox
              label="Setel Sebagai Aktif"
              id="period_is_active"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
              * Menyetel ini sebagai aktif akan otomatis menonaktifkan periode aktif lainnya saat ini di database.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-4 border-t border-zinc-100 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/academic-years")}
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
    </PermissionGate>
  );
}
