"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { ArrowLeft, Save, Building2, MapPin, ShieldAlert } from "lucide-react";

export default function EditBranchPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const branchId = params?.id ? Number(params.id) : null;
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const isSuperAdmin = hasRole("Super Admin");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Form states
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState<number | "">("");
  const [holidayPolicy, setHolidayPolicy] = useState("AllHolidays");
  const [isLoading, setIsLoading] = useState(true);
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const canRead = hasRole("Super Admin") || hasPermission("company-branches:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-branches:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-branches:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-branches:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canUpdate) {
      router.push("/dashboard");
    }
  }, [authLoading, canUpdate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Cabang Perusahaan > Edit Cabang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch branch details
  useEffect(() => {
    const fetchBranchDetail = async () => {
      if (!branchId) return;
      try {
        const res = await api.get(`/v1/company/branches/${branchId}`);
        const data = res.data?.data || res.data;
        setName(data.name || "");
        setAddress(data.address || "");
        setLatitude(data.latitude ? data.latitude.toString() : "");
        setLongitude(data.longitude ? data.longitude.toString() : "");
        setRadius(data.geofence_radius !== null && data.geofence_radius !== undefined ? data.geofence_radius : "");
        setHolidayPolicy(data.holiday_policy || "AllHolidays");
      } catch (err) {
console.error("Gagal memuat detail cabang:", err);
        showToast("Error", "Gagal memuat data kantor cabang.", "error");
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading) {
      fetchBranchDetail();
    }
  }, [branchId, authLoading]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!name.trim()) {
      showToast("Validasi Gagal", "Nama kantor cabang wajib diisi.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!address.trim()) {
      showToast("Validasi Gagal", "Alamat lengkap wajib diisi.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      setIsSaving(true);
      const payload: any = {
        company_id: companyId,
        name: name.trim(),
        address: address.trim(),
        holiday_policy: holidayPolicy,
      };

      if (latitude) payload.latitude = Number(latitude);
      if (longitude) payload.longitude = Number(longitude);
      if (radius !== "") payload.geofence_radius = Number(radius);

      await api.put(`/v1/company/branches/${branchId}`, payload);

      if (typeof window !== "undefined") {
        sessionStorage.setItem("alert_message_success", `Kantor cabang '${name.trim()}' berhasil diperbarui.`);
      }
      
      router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches");
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
console.error("Gagal memperbarui cabang:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors
        ? Object.values(validationErrors).flat().join("\n")
        : (err.response?.data?.message || "Terjadi kesalahan saat memperbarui cabang.");
      showToast("Gagal Menyimpan", errorText, "error");
    }
  };

  if (authLoading || isLoading) {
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
          onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches")}
          className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 hover:text-zinc-950 transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar Cabang
        </button>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm w-full">
        <div className="border-b border-zinc-100 pb-3 flex items-center gap-2 mb-6">
          <Building2 size={18} className="text-zinc-700" />
          <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Formulir Edit Kantor Cabang
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                label="Nama Kantor Cabang"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kantor Cabang Bandung"
                required
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5 w-full">
              <label htmlFor="address" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Alamat Lengkap Kantor
              </label>
              <textarea
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Masukkan alamat lengkap cabang operasional..."
                rows={3}
                className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-3.5 pr-3.5 py-2 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white"
              ></textarea>
            </div>

            <Input
              label="Koordinat Latitude GPS"
              id="latitude"
              type="text"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="e.g. -6.917464"
            />

            <Input
              label="Koordinat Longitude GPS"
              id="longitude"
              type="text"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="e.g. 107.619122"
            />

            <Input
              label="Radius Geofence (Meter)"
              id="radius"
              type="number"
              min="1"
              value={radius}
              onChange={(e) => setRadius(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="e.g. 50"
            />

            <div className="space-y-1.5 w-full">
              <label htmlFor="holidayPolicy" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Kebijakan Hari Libur Cabang
              </label>
              <select
                id="holidayPolicy"
                value={holidayPolicy}
                onChange={(e) => setHolidayPolicy(e.target.value)}
                className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-3.5 pr-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-zinc-500 focus:bg-white"
              >
                <option value="AllHolidays">Seluruh Hari Libur (Nasional + Akhir Pekan)</option>
                <option value="NationalHolidaysOnly">Hanya Hari Libur Nasional</option>
                <option value="NoHolidays">Tanpa Hari Libur</option>
              </select>
            </div>
          </div>

          <div className="border-t border-zinc-200 pt-4 flex items-center justify-between">
            <p className="text-sm text-zinc-400 flex items-center gap-1.5">
              <MapPin size={16} className="text-zinc-400" />
              Radius menentukan jangkauan absensi siswa di cabang tersebut.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches")}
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
                Simpan Perubahan
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

