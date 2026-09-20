"use client";

import React from "react";
import { useAuthStore } from "@/stores/useAuthStore";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createSchoolCompanySchema, CreateSchoolCompanyInput } from "@/schemas";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";

import SubpageHeader from "@/components/ui/SubpageHeader";
import { Building2, Save, X } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

import { useCreateCompanyMutation } from "@/hooks/mutations/company/companiesMutations";

export default function CreateCompanyPage() {
  const { hasPermission } = useAuthStore();

  const router = useRouter();

  const canCreate = hasPermission("companies:create");
  const createCompanyMutation = useCreateCompanyMutation();


  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateSchoolCompanyInput>({
    resolver: zodResolver(createSchoolCompanySchema),
    defaultValues: {
      name: "",
      email: "",
      website: "",
      student_quota: 0,
      partnership_status: "Active",
    },
  });

  const onSubmit = async (data: CreateSchoolCompanyInput) => {


    try {
      const companyPayload = {
        name: data.name.trim(),
        email: data.email?.trim() || undefined,
        website: data.website?.trim() || undefined,
        student_quota: Number(data.student_quota),
        partnership_status: data.partnership_status,
      };

      await createCompanyMutation.mutateAsync(companyPayload);

      router.push("/dashboard/school/companies");
    } catch {
    }
  };

  const isSubmitting = createCompanyMutation.isPending;

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/companies">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Perusahaan Mitra Baru"
          subtitle="Daftarkan profil instansi / perusahaan baru untuk penempatan praktik kerja lapangan."
          backUrl="/dashboard/school/companies"
          icon={Building2}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-2 flex items-center gap-2">
                <Building2 size={16} className="text-slate-500" />
                Profil Instansi & Perusahaan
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
                    {...register("partnership_status")}
                    options={[
                      { value: "Active", label: "Perusahaan Aktif" },
                      { value: "Pending", label: "Pending" },
                      { value: "Expired", label: "Expired" },
                      { value: "Suspended", label: "Non-Aktif / Suspended" },
                    ]}
                  />
                </div>
              </div>
            </div>



            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200">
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
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="teal-internity"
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