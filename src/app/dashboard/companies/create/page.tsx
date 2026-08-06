"use client";

import React, { useState, useRef, useEffect } from "react";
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
import { getErrorMessage } from "@/lib/utils";
import { companyService, userService } from "@/services";

export default function CreateCompanyPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const [adminRoleId, setAdminRoleId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const canCreate = hasPermission("companies:create");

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
      description: "",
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
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchAdminRole = async () => {
      try {
        const res = await userService.getAssignableRoles();
        const resObj = res.data as Record<string, unknown>;
        const roles = Array.isArray(resObj?.data) ? resObj.data : Array.isArray(res.data) ? res.data : [];
        if (isMounted && Array.isArray(roles)) {
          const found = (roles as Record<string, unknown>[]).find(
            (r) => r.name === "Admin Perusahaan" || r.role_type === "company"
          );
          if (found?.id) {
            setAdminRoleId(Number(found.id));
          }
        }
      } catch (err) {
        console.error("Gagal mengambil role Admin Perusahaan:", err);
      }
    };
    fetchAdminRole();
    return () => {
      isMounted = false;
    };
  }, [authLoading]);

  const onSubmit = async (data: SchoolCompanyInput) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (createAdminAccount) {
      if (!data.admin_name?.trim()) {
        toast.error("Nama lengkap admin wajib diisi.");
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      if (!data.admin_email?.trim()) {
        toast.error("Email admin wajib diisi.");
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      if (!data.admin_password || data.admin_password.length < 8) {
        toast.error("Password admin minimal 8 karakter.");
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const companyPayload = {
        name: data.name.trim(),
        description: data.description?.trim() || null,
        email: data.email?.trim() || null,
        website: data.website?.trim() || null,
        student_quota: data.student_quota,
        partnership_status: data.is_active ? "Active" : "Suspended",
      };

      const compRes = await companyService.createSchoolCompany(companyPayload as Parameters<typeof companyService.createSchoolCompany>[0]);
      const compResObj = compRes.data as Record<string, unknown>;
      const compData = (compResObj?.data || compResObj) as Record<string, unknown>;
      const createdCompanyId = Number(compData?.id);

      if (createAdminAccount && createdCompanyId) {
        try {
          let roleIdToUse = adminRoleId;
          if (!roleIdToUse) {
            const rolesRes = await userService.getRoles();
            const rolesResObj = rolesRes.data as Record<string, unknown>;
            const rolesList = Array.isArray(rolesResObj?.data) ? rolesResObj.data : Array.isArray(rolesRes.data) ? rolesRes.data : [];
            const found = (rolesList as Record<string, unknown>[]).find(
              (r) => r.name === "Admin Perusahaan" || r.role_type === "company"
            );
            if (found?.id) roleIdToUse = Number(found.id);
          }

          if (!roleIdToUse) {
            toast.error("Role Admin Perusahaan tidak ditemukan dalam sistem.");
            await companyService.deleteSchoolCompany(createdCompanyId);
            isSubmittingRef.current = false;
            setIsSubmitting(false);
            return;
          }

          const userPayload = {
            username: data.admin_email?.split("@")[0] || data.admin_name?.toLowerCase().replace(/\s+/g, "_") || "",
            full_name: data.admin_name?.trim() || "",
            email: data.admin_email?.trim() || "",
            password: data.admin_password || "",
            company_id: createdCompanyId,
            role_ids: [roleIdToUse],
            position: "Admin Perusahaan",
          };

          const userRes = await userService.createUser(userPayload);
          const userResObj = userRes.data as Record<string, unknown>;
          const userData = (userResObj?.data || userResObj) as Record<string, unknown>;
          const createdUserId = Number(userData?.id || userData?.user_id);

          if (createdUserId) {
            const supervisorsRes = await companyService.getSupervisors({ company_id: createdCompanyId });
            const resObj = supervisorsRes.data as Record<string, unknown>;
            const supList = Array.isArray(resObj?.data) ? resObj.data : Array.isArray(supervisorsRes.data) ? supervisorsRes.data : [];
            const autoCreatedSup = (supList as Record<string, unknown>[]).find(
              (s) => Number(s.user_id) === Number(createdUserId)
            );

            const createdSupervisorId = autoCreatedSup ? Number(autoCreatedSup.id) : null;
            if (createdSupervisorId) {
              await companyService.updateSchoolCompany(createdCompanyId, {
                admin_supervisor_id: createdSupervisorId,
              } as Parameters<typeof companyService.updateSchoolCompany>[1]);
            }
          }
        } catch (adminErr) {
          console.warn("Gagal menautkan admin_supervisor_id pada perusahaan:", adminErr);
          toast.error("Perusahaan berhasil dibuat, tetapi gagal menautkan Admin Utama secara otomatis.");
        }
      }

      sessionStorage.setItem("alert_message_success", `Mitra perusahaan '${data.name}' berhasil didaftarkan!`);
      router.push("/dashboard/companies");
    } catch (err: unknown) {
      console.error("Gagal mendaftarkan perusahaan:", err);
      toast.error(getErrorMessage(err));
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate canAccess={canCreate}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Mitra Industri Baru"
          subtitle="Daftarkan profil instansi / mitra industri baru untuk penempatan praktik kerja lapangan."
          backUrl="/dashboard/companies"
          icon={Building2}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
                <Building2 size={16} className="text-zinc-600" />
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

                <div className="sm:col-span-2">
                  <Textarea
                    label="Deskripsi Perusahaan (Opsional)"
                    {...register("description")}
                    error={errors.description?.message}
                    placeholder="Deskripsi singkat mengenai profil instansi / bidang industri..."
                    rows={3}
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

            <div className="pt-4 border-t border-zinc-100 space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-xl border border-zinc-200 bg-zinc-50/50">
                <input
                  type="checkbox"
                  id="toggleAdminAccount"
                  checked={createAdminAccount}
                  onChange={(e) => setValue("create_admin", e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor="toggleAdminAccount" className="text-sm font-bold text-zinc-900 cursor-pointer flex items-center gap-2">
                  <UserPlus size={18} className="text-primary" />
                  Buat Akun Admin Perusahaan Sekaligus
                </label>
              </div>

              {createAdminAccount && (
                <div className="p-5 rounded-xl border border-zinc-200 bg-white shadow-xs space-y-4 animate-in fade-in duration-200">
                  <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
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

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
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
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save size={14} />
                  {isSubmitting ? "Menyimpan..." : "Daftarkan Mitra"}
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}