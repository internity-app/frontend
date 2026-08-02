"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { companyService } from "@/services";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { Building2, Mail, Globe, Users, Save, ShieldAlert } from "lucide-react";
import Badge from "@/components/ui/Badge";
import PermissionGate from "@/components/auth/PermissionGate";
import { Company } from "@/types";

export default function CompanyProfilePage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  const userRec = (user as unknown) as Record<string, unknown> | null;
  const companyId = userRec?.company_id || (userRec?.profile as Record<string, unknown>)?.company_id || (userRec?.company_supervisor as Record<string, unknown>)?.company_id || (userRec?.companySupervisor as Record<string, unknown>)?.company_id;

  // Form states
  const [company, setCompany] = useState<Company | null>(null);
  const [isCompanyLoading, setIsCompanyLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [quota, setQuota] = useState<number | "">("");

  // Sync header title
  useEffect(() => {
    setHeaderTitle("Profil Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("company-profile:read");
  const canUpdate = hasPermission("company-profile:update");

  // Fetch company detail
  const fetchCompanyDetail = async () => {
    if (!companyId || authLoading) return;
    try {
      setIsCompanyLoading(true);
      const res = await companyService.getSchoolCompanyById(companyId as string | number);
      const comp = (res.data?.data || res.data || {}) as Company;
      setCompany(comp);
      setName(comp.name ?? "");
      setEmail(comp.email ?? "");
      setWebsite(comp.website ?? "");
      setQuota(comp.student_quota !== undefined && comp.student_quota !== null ? comp.student_quota : "");
    } catch (err) {
      console.error("Gagal mengambil profil perusahaan:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsCompanyLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanyDetail();
  }, [companyId, authLoading]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!name.trim()) {
      toast.error("Nama perusahaan wajib diisi.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        website: website.trim(),
        student_quota: quota !== "" ? Number(quota) : null
      };

      await companyService.updateSchoolCompany(companyId as string | number, payload);
      
      toast.success("Profil perusahaan berhasil diperbarui.");
      setCompany((prev) => (prev ? { ...prev, ...payload } : null));
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  if (isCompanyLoading && !authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-amber-800">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Akun Anda belum terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi Admin Sekolah untuk menautkan akun Anda ke instansi perusahaan.
            </p>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Profil Perusahaan (DUDI)"
          subtitle="Kelola identitas utama, kontak penanggung jawab, serta informasi mitra industri Anda."
          icon={Building2}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Card: Company Quick Stats */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm flex flex-col items-center">
              {/* Banner gradient */}
              <div className="w-full h-24 bg-linear-to-r from-primary to-zinc-950 relative"></div>
              
              {/* Logo icon */}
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
                <Badge variant="neutral">
                  Status Kemitraan: {company?.partnership_status || "Active"}
                </Badge>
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
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      type="submit"
                      variant="solid"
                      size="sm"
                      disabled={isSaving}
                      isLoading={isSaving}
                      className="flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Save size={14} />
                      Simpan Perubahan
                    </Button>
                  </PermissionGate>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
