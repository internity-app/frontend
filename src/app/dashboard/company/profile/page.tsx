"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { Building2, Mail, Globe, Users, Save, ShieldAlert } from "lucide-react";

export default function CompanyProfilePage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const companyId = user?.profile?.company_id;

  // Form states
  const [company, setCompany] = useState<any>(null);
  const [isCompanyLoading, setIsCompanyLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [quota, setQuota] = useState<number | "">("");

  // Toast notification state
  const [toast, setToast] = useState({
    open: false,
    title: "",
    msg: "",
    type: "success" as "success" | "info" | "error"
  });

  // Sync header title
  useEffect(() => {
    setHeaderTitle("Profil Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Auth protection check
  useEffect(() => {
    if (!authLoading) {
      const isSuperAdmin = hasRole("Super Admin");
      const canRead = isSuperAdmin || hasPermission("company-profile:read");
      const canUpdate = isSuperAdmin || hasPermission("company-profile:update");
      if (!canRead) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Fetch company detail
  const fetchCompanyDetail = async () => {
    if (!companyId || authLoading) return;
    try {
      setIsCompanyLoading(true);
      const res = await api.get(`/v1/school/companies/${companyId}`);
      const comp = res.data?.data || res.data || {};
      setCompany(comp);
      setName(comp.name || "");
      setEmail(comp.email || "");
      setWebsite(comp.website || "");
      setQuota(comp.student_quota !== undefined && comp.student_quota !== null ? comp.student_quota : "");
    } catch (err) {
      console.error("Gagal mengambil profil perusahaan:", err);
      showToast("Error", "Gagal memuat profil perusahaan.", "error");
    } finally {
      setIsCompanyLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanyDetail();
  }, [companyId, authLoading]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!name.trim()) {
      showToast("Validasi Gagal", "Nama perusahaan wajib diisi.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!companyId) {
      showToast("Error", "ID perusahaan tidak terasosiasi dengan akun Anda.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        email: email.trim() || null,
        website: website.trim() || null,
        student_quota: quota === "" ? 0 : Number(quota),
      };

      await api.put(`/v1/school/companies/${companyId}`, payload);
      showToast("Berhasil", "Profil perusahaan berhasil diperbarui.", "success");
      fetchCompanyDetail();
    } catch (err: any) {
      console.error("Gagal mengupdate profil perusahaan:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors
        ? Object.values(validationErrors).flat().join("\n")
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showToast("Gagal Menyimpan", errorText, "error");
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  if (authLoading || isCompanyLoading) {
    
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
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!companyId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-red-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-red-800">Akses Ditolak / Profil Tidak Valid</h3>
          <p className="text-sm text-red-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi Hubin atau Admin Sekolah untuk menautkan akun Anda ke perusahaan.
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Card: Company Quick Stats */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm flex flex-col items-center">
            {/* Banner gradient */}
            <div className="w-full h-24 bg-linear-to-r from-primary to-zinc-950 relative"></div>
            
            {/* Avatar / Logo mockup */}
            <div className="relative -mt-12 mb-4">
              <div className="h-24 w-24 rounded-lg border-4 border-white bg-zinc-50 flex items-center justify-center shadow-md overflow-hidden">
                <Building2 size={40} className="text-primary" />
              </div>
            </div>

            {/* Title / Name */}
            <div className="space-y-1.5 text-center px-6 pb-5 w-full">
              <h2 className="text-lg font-bold text-zinc-950 tracking-tight line-clamp-2">
                {company?.name || "Nama Perusahaan"}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-bold bg-zinc-100 text-zinc-800 border border-zinc-200">
                Status Kemitraan: {company?.partnership_status || "Pending"}
              </span>
            </div>

            {/* Quick Details List */}
            <div className="w-full px-6 py-4 border-t border-zinc-100 bg-zinc-50/50 space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 font-semibold flex items-center gap-1.5">
                  <Mail size={14} className="text-zinc-400" />
                  Email Kantor:
                </span>
                <span className="text-zinc-700 truncate max-w-45" title={company?.email || "-"}>
                  {company?.email || "-"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 font-semibold flex items-center gap-1.5">
                  <Globe size={14} className="text-zinc-400" />
                  Website:
                </span>
                <span className="text-zinc-700 truncate max-w-45" title={company?.website || "-"}>
                  {company?.website || "-"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 font-semibold flex items-center gap-1.5">
                  <Users size={14} className="text-zinc-400" />
                  Kuota PKL:
                </span>
                <span className="font-bold text-zinc-800">
                  {company?.student_quota || 0} Siswa
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Profile Form */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-zinc-100 pb-3 flex items-center gap-2">
              <Building2 size={18} className="text-zinc-700" />
              <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                Informasi & Identitas Mitra
              </h3>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Nama Perusahaan"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masukkan nama resmi perusahaan"
                    required
                  />
                </div>

                <Input
                  label="Email Kantor"
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. info@company.com"
                />

                <Input
                  label="Website Perusahaan"
                  type="text"
                  id="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="e.g. https://company.com"
                />

                <div className="sm:col-span-2">
                  <Input
                    label="Kuota Siswa PKL"
                    type="number"
                    id="quota"
                    min="0"
                    value={quota}
                    onChange={(e) => setQuota(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="Masukkan kuota penempatan maksimum"
                  />
                  <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
                    Kuota siswa menentukan batas maksimum siswa yang dapat dipetakan secara aktif di seluruh cabang perusahaan ini.
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-zinc-100">
                <Button
                  type="submit"
                  variant="solid"
                  className="bg-primary hover:bg-primary-hover text-white flex items-center gap-1.5"
                  disabled={isSaving || !(hasRole("Super Admin") || hasPermission("company-profile:update"))}
                  isLoading={isSaving}
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}


