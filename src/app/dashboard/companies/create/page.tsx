"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolCompanySchema, SchoolCompanyInput } from "@/schemas";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Building2, Save, X, UserPlus, ShieldCheck } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { useCreateCompanyMutation, useCreateCompanyWithAdminMutation } from "@/hooks/mutations/useCompanyMutations";

export default function CreateCompanyPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const canCreate = hasPermission("companies:create");
  const createCompanyMutation = useCreateCompanyMutation();
  const createCompanyWithAdminMutation = useCreateCompanyWithAdminMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SchoolCompanyInput>({
    resolver: zodResolver(schoolCompanySchema),
    defaultValues: {
      name: "",
      email: "",
      website: "",
      student_quota: 0,
      is_active: true,
      create_admin: false,
      admin_name: "",
      admin_email: "",
      admin_password: "",
    },
  });

  const createAdminAccount = watch("create_admin");

  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Tambah Perusahaan");
  }, [setHeaderTitle]);

  const onSubmit = async (data: SchoolCompanyInput) => {
    if (createAdminAccount) {
      if (!data.admin_name?.trim()) {
        toast.error("Nama lengkap admin wajib diisi.");
        return;
      }
      if (!data.admin_email?.trim()) {
        toast.error("Email admin wajib diisi.");
        return;
      }
      if (!data.admin_password || data.admin_password.length < 8) {
        toast.error("Password admin minimal 8 karakter.");
        return;
      }
    }

    try {
      const companyPayload = {
        name: data.name.trim(),
        email: data.email?.trim() || undefined,
        website: data.website?.trim() || undefined,
        student_quota: Number(data.student_quota),
        partnership_status: data.is_active ? "Active" : "Suspended",
      };

      if (createAdminAccount) {
        await createCompanyWithAdminMutation.mutateAsync({
          companyData: companyPayload,
          adminData: {
            full_name: data.admin_name!.trim(),
            username: data.admin_email!.split("@")[0] || data.admin_name!.toLowerCase().replace(/\s+/g, "_"),
            email: data.admin_email!.trim(),
            password: data.admin_password!,
          },
        });
      } else {
        await createCompanyMutation.mutateAsync(companyPayload);
      }

      router.push("/dashboard/companies");
    } catch {
      // Handled by global error interceptor
    }
  };

  const isSubmitting = createCompanyMutation.isPending || createCompanyWithAdminMutation.isPending;

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/companies">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Mitra Industri Baru"
          subtitle="Daftarkan profil instansi / mitra industri baru untuk penempatan praktik kerja lapangan."
          backUrl="/dashboard/companies"
          icon={Building2}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-2 flex items-center gap-2">
                <Building2 size={16} className="text-text-muted" />
                Profil Instansi & Mitra Industri
              </h4>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Nama Instansi / Perusahaan *"
                    type="text"
                    {...register("name")}
                    error={errors.name?.message}
                    placeholder="cth. PT. Solusi Teknologi Nusantara"
                  />
                </div>

                <div>
                  <Input
                    label="Email Kantor Pusat (Opsional)"
                    type="email"
                    {...register("email")}
                    error={errors.email?.message}
                    placeholder="cth. contact@perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Website Resmi (Opsional)"
                    type="text"
                    {...register("website")}
                    error={errors.website?.message}
                    placeholder="cth. www.perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Kuota Penerimaan Siswa *"
                    type="number"
                    min={0}
                    {...register("student_quota")}
                    error={errors.student_quota?.message}
                  />
                </div>

                <div className="space-y-1.5">
                  <Select
                    label="Status Kemitraan *"
                    value={watch("is_active") ? "Active" : "Suspended"}
                    onChange={(e) => setValue("is_active", e.target.value === "Active")}
                    options={[
                      { value: "Active", label: "Perusahaan Aktif" },
                      { value: "Suspended", label: "Non-Aktif / Suspended" },
                    ]}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-xl border border-border bg-bg">
                <input
                  type="checkbox"
                  id="toggleAdminAccount"
                  checked={createAdminAccount}
                  onChange={(e) => setValue("create_admin", e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor="toggleAdminAccount" className="text-sm font-bold text-navy cursor-pointer flex items-center gap-2">
                  <UserPlus size={18} className="text-primary" />
                  Buat Akun Admin Perusahaan Sekaligus
                </label>
              </div>

              {createAdminAccount && (
                <div className="p-5 rounded-xl border border-border bg-white shadow-xs space-y-4 animate-in fade-in duration-200">
                  <h4 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-2 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-emerald-600" />
                    Kredensial Akun Admin Perusahaan Baru
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Input
                        label="Nama Lengkap Admin *"
                        type="text"
                        {...register("admin_name")}
                        error={errors.admin_name?.message}
                        placeholder="cth. Budi Santoso, S.Kom"
                      />
                    </div>

                    <div>
                      <Input
                        label="Email Admin *"
                        type="email"
                        {...register("admin_email")}
                        error={errors.admin_email?.message}
                        placeholder="cth. admin@perusahaan.com"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <Input
                        label="Password Akun Admin *"
                        type="password"
                        {...register("admin_password")}
                        error={errors.admin_password?.message}
                        placeholder="Minimal 8 karakter"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
                disabled={isSubmitting}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  size="sm"
                  isLoading={isSubmitting}
                  className="flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save size={14} />
                  Daftarkan Mitra
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}