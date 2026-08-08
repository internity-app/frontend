"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyProfileSchema, CompanyProfileInput } from "@/schemas";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { Building2, Mail, Globe, Users, Save, ShieldAlert, RefreshCw } from "lucide-react";
import Badge from "@/components/ui/Badge";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { useCompanyDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyMutation } from "@/hooks/mutations/useCompanyMutations";

export default function CompanyProfilePage() {
  const { user, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  const companyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;

  const canRead = hasPermission("company-profile:read");
  const canUpdate = hasPermission("company-profile:update");

  const { data: company, isLoading: isCompanyLoading } = useCompanyDetailQuery(
    (companyId as number | string) || null,
    !authLoading && Boolean(companyId)
  );

  const updateCompanyMutation = useUpdateCompanyMutation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyProfileInput>({
    resolver: zodResolver(companyProfileSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "-",
      address: "-",
      website: "",
    },
  });

  useEffect(() => {
    setHeaderTitle("Profil Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (company) {
      setValue("name", company.name ?? "");
      setValue("email", company.email ?? "");
      setValue("phone", company.phone ?? "");
      setValue("address", company.address ?? "");
      setValue("website", company.website ?? "");
    }
  }, [company, setValue]);

  const onSubmit = async (data: CompanyProfileInput) => {
    if (!companyId) return;

    try {
      const payload = {
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        website: data.website ? data.website.trim() : undefined,
      };

      await updateCompanyMutation.mutateAsync({
        id: companyId as number | string,
        payload,
      });
    } catch (err: unknown) {
      console.error("Gagal memperbarui profil perusahaan:", err);
    }
  };

  if (isCompanyLoading && !authLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center text-text-muted gap-2">
        <RefreshCw size={24} className="animate-spin text-text-muted/70" />
        <span className="text-xs font-medium">Memuat profil perusahaan...</span>
      </div>
    );
  }

  if (!companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-text-muted leading-relaxed">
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
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-lg border border-border bg-white overflow-hidden shadow-sm flex flex-col items-center">
              <div className="w-full h-24 bg-linear-to-r from-primary to-navy relative"></div>

              <div className="relative -mt-12 mb-4">
                <div className="h-24 w-24 rounded-lg border-4 border-white bg-bg flex items-center justify-center shadow-md overflow-hidden">
                  <Building2 size={40} className="text-primary" />
                </div>
              </div>

              <div className="space-y-1.5 text-center px-6 pb-5 w-full">
                <h2 className="text-lg font-bold text-navy tracking-tight line-clamp-2">
                  {company?.name || "Nama Perusahaan"}
                </h2>
                <Badge variant="neutral">
                  Status Kemitraan: {company?.partnership_status || "Active"}
                </Badge>
              </div>

              <div className="w-full px-6 py-4 border-t border-border bg-bg/50 space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-text-muted font-semibold flex items-center gap-1.5">
                    <Mail size={14} className="text-text-muted" />
                    Email Kantor:
                  </span>
                  <span className="text-navy truncate max-w-45" title={company?.email || "-"}>
                    {company?.email || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-text-muted font-semibold flex items-center gap-1.5">
                    <Globe size={14} className="text-text-muted" />
                    Website:
                  </span>
                  <span className="text-navy truncate max-w-45" title={company?.website || "-"}>
                    {company?.website || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-text-muted font-semibold flex items-center gap-1.5">
                    <Users size={14} className="text-text-muted" />
                    Kuota PKL:
                  </span>
                  <span className="font-bold text-navy">
                    {company?.student_quota || 0} Siswa
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
              <div className="border-b border-border pb-3 flex items-center gap-2">
                <Building2 size={18} className="text-navy" />
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                  Informasi & Identitas Mitra
                </h3>
              </div>

              <form
                noValidate
                onSubmit={handleSubmit(onSubmit, (formErrors) => {
                  const firstKey = Object.keys(formErrors)[0];
                  const firstErr = formErrors[firstKey as keyof typeof formErrors];
                  if (firstErr?.message) {
                    toast.error(String(firstErr.message));
                  } else {
                    toast.error("Mohon periksa kembali kelengkapan form.");
                  }
                })}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Input
                      label="Nama Perusahaan *"
                      id="name"
                      {...register("name")}
                      error={errors.name?.message}
                      placeholder="Masukkan nama resmi perusahaan"
                    />
                  </div>

                  <Input
                    label="Email Kantor *"
                    type="email"
                    id="email"
                    {...register("email")}
                    error={errors.email?.message}
                    placeholder="e.g. info@company.com"
                  />

                  <Input
                    label="Nomor Telepon *"
                    type="text"
                    id="phone"
                    {...register("phone")}
                    error={errors.phone?.message}
                    placeholder="e.g. 021-12345678"
                  />

                  <Input
                    label="Website Perusahaan (Opsional)"
                    type="text"
                    id="website"
                    {...register("website")}
                    error={errors.website?.message}
                    placeholder="e.g. https://company.com"
                  />

                  <div className="sm:col-span-2">
                    <Input
                      label="Alamat Lengkap *"
                      id="address"
                      {...register("address")}
                      error={errors.address?.message}
                      placeholder="Masukkan alamat lengkap perusahaan"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      type="submit"
                      variant="solid"
                      size="sm"
                      isLoading={updateCompanyMutation.isPending}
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
