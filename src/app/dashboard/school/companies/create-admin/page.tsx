"use client";

import React, { useMemo, useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyAdminSchema, CompanyAdminInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useCreateUserMutation } from "@/hooks/mutations/useUserMutations";
import { useAssignableRolesQuery } from "@/hooks/queries/useUserQueries";
import { companyService } from "@/services";
import { ROLE_IDS } from "@/constants";
import { UserPayload } from "@/types";
import { Building2, UserPlus, Save, X, Info, ShieldAlert } from "lucide-react";

function CreateCompanyAdminForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCompanyIdParam = searchParams.get("company_id");

  const [companyLabel, setCompanyLabel] = useState("");
  const { data: rolesRes, isLoading: isRolesLoading } = useAssignableRolesQuery();
  const createUserMutation = useCreateUserMutation();

  const adminPerusahaanRole = useMemo(() => {
    return Array.isArray(rolesRes)
      ? rolesRes.find((r) => r.id === ROLE_IDS.ADMIN_PERUSAHAAN || r.name === "Admin Perusahaan")
      : undefined;
  }, [rolesRes]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyAdminInput>({
    resolver: zodResolver(companyAdminSchema),
    defaultValues: {
      username: "",
      full_name: "",
      email: "",
      phone_number: "",
      position: "",
      password: "",
      password_confirmation: "",
      company_id: initialCompanyIdParam ? Number(initialCompanyIdParam) : 0,
    },
  });

  const companyId = useWatch({
    control,
    name: "company_id",
  });

  useEffect(() => {
    if (initialCompanyIdParam) {
      const numId = Number(initialCompanyIdParam);
      if (numId > 0) {
        companyService
          .getSchoolCompanyById(numId)
          .then((res) => {
            const comp = res.data;
            if (comp?.name) {
              setCompanyLabel(comp.name);
              setValue("company_id", comp.id, { shouldValidate: true });
            }
          })
          .catch(() => {
            // Abaikan jika tidak ditemukan
          });
      }
    }
  }, [initialCompanyIdParam, setValue]);

  const fetchCompanyOptions = useCallback(
    async ({ search: query, per_page = 20 }: { search: string; per_page?: number }) => {
      const res = await companyService.getCompanies({ search: query, per_page });
      const list = res.data?.data || [];
      return list.map((c) => ({
        value: String(c.id),
        label: c.name,
      }));
    },
    []
  );

  const onSubmit = async (data: CompanyAdminInput) => {
    if (!adminPerusahaanRole) return;

    const payload: UserPayload = {
      username: data.username,
      full_name: data.full_name,
      email: data.email,
      phone_number: data.phone_number || undefined,
      position: data.position || null,
      password: data.password,
      password_confirmation: data.password_confirmation,
      role_ids: [adminPerusahaanRole.id],
      company_id: data.company_id,
    };

    try {
      await createUserMutation.mutateAsync(payload);
      router.push("/dashboard/school/companies");
    } catch {
      // Error ditangani oleh mutation interceptors
    }
  };

  const isSubmitting = createUserMutation.isPending;

  return (
    <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="flex items-start gap-3 bg-blue/10 border-l-4 border-blue p-4 rounded-r-md">
          <Info className="h-5 w-5 text-blue shrink-0 mt-0.5" />
          <div className="text-sm text-blue">
            Akun ini akan langsung ditetapkan sebagai <strong>Admin Perusahaan</strong> dan otomatis tertaut dengan perusahaan yang dipilih.
          </div>
        </div>

        {!isRolesLoading && !adminPerusahaanRole && (
          <div className="flex items-start gap-3 bg-danger/10 border-l-4 border-danger p-4 rounded-r-md">
            <ShieldAlert className="h-5 w-5 text-danger shrink-0 mt-0.5" />
            <div className="text-sm text-danger">
              Role <strong>Admin Perusahaan</strong> tidak ditemukan dalam sistem. Harap hubungi Administrator Sistem.
            </div>
          </div>
        )}

        <div className="space-y-4">
          <h4 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-2 flex items-center gap-2">
            <Building2 size={16} className="text-text-muted" />
            Mitra Perusahaan
          </h4>

          <div>
            <AsyncSelect
              label="Perusahaan Mitra *"
              placeholder="Cari nama perusahaan mitra..."
              value={companyId ? String(companyId) : ""}
              initialLabel={companyLabel}
              onChange={(val, opt) => {
                setValue("company_id", Number(val), { shouldValidate: true });
                setCompanyLabel(opt?.label || "");
              }}
              fetchOptions={fetchCompanyOptions}
              error={errors.company_id?.message}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-2 flex items-center gap-2">
            <UserPlus size={16} className="text-text-muted" />
            Informasi Akun Admin
          </h4>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nama Lengkap *"
              placeholder="Masukkan nama lengkap"
              {...register("full_name")}
              error={errors.full_name?.message}
            />
            <Input
              label="Username *"
              placeholder="Masukkan username unik"
              {...register("username")}
              error={errors.username?.message}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Alamat Email *"
              type="email"
              placeholder="nama@perusahaan.com"
              {...register("email")}
              error={errors.email?.message}
            />
            <Input
              label="Nomor Telepon / WhatsApp"
              placeholder="Contoh: 08123456789"
              {...register("phone_number")}
              error={errors.phone_number?.message}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Jabatan / Posisi"
              placeholder="Contoh: HR Manager"
              {...register("position")}
              error={errors.position?.message}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Kata Sandi (Password) *"
              type="password"
              placeholder="Minimal 8 karakter"
              {...register("password")}
              error={errors.password?.message}
            />
            <Input
              label="Konfirmasi Kata Sandi *"
              type="password"
              placeholder="Ulangi kata sandi"
              {...register("password_confirmation")}
              error={errors.password_confirmation?.message}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/school/companies")}
            disabled={isSubmitting}
            className="flex items-center gap-1.5 cursor-pointer"
          >
            <X size={14} />
            Batal
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            isLoading={isSubmitting}
            disabled={isSubmitting || isRolesLoading || !adminPerusahaanRole}
            className="flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Save size={14} />
            Buat Akun Admin
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function CreateCompanyAdminPage() {
  const { hasPermission } = useAuthStore();
  const canAccess = hasPermission("companies:create") || hasPermission("users:create");

  return (
    <PermissionGate canAccess={canAccess} redirectTo="/dashboard/school/companies">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Buat Akun Admin Perusahaan"
          subtitle="Daftarkan akun pengelola industri baru yang langsung bertindak sebagai Admin Perusahaan pada mitra terpilih."
          backUrl="/dashboard/school/companies"
          icon={UserPlus}
        />

        <Suspense fallback={<div className="p-6 text-sm text-text-muted">Memuat formulir...</div>}>
          <CreateCompanyAdminForm />
        </Suspense>
      </div>
    </PermissionGate>
  );
}
