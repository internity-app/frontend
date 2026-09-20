"use client";

import React, { useEffect, useState, use, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";

import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { Building2, Save, X, RefreshCw } from "lucide-react";

import { CompanySupervisor } from "@/types";
import { useCompanyDetailQuery } from '@/hooks/queries/company/companiesQueries';
import { useCompanySupervisorsQuery } from '@/hooks/queries/school/schoolSupervisorsQueries';
import { useUpdateCompanyMutation } from "@/hooks/mutations/company/companiesMutations";
import { updateSchoolCompanySchema, UpdateSchoolCompanyInput } from "@/schemas";

export default function EditCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const companyId = resolvedParams.id;
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const [selectedAdminSupervisorLabel, setSelectedAdminSupervisorLabel] = useState<string>("");
  const canUpdate = hasPermission("companies:update");

  const { data: companyDetail, isLoading: isDetailLoading } = useCompanyDetailQuery(companyId);
  const { data: supervisorsQueryResult } = useCompanySupervisorsQuery(
    companyId,
    { per_page: 20 },
    Boolean(companyId)
  );
  const supervisorsList = useMemo(() => supervisorsQueryResult || [], [supervisorsQueryResult]);
  const updateCompanyMutation = useUpdateCompanyMutation();

  const adminSupervisorLabel =
    selectedAdminSupervisorLabel ||
    companyDetail?.admin_supervisor?.full_name ||
    companyDetail?.admin_supervisor?.username ||
    (companyDetail?.admin_supervisor_id ? "Terpilih" : "");

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<UpdateSchoolCompanyInput>({
    resolver: zodResolver(updateSchoolCompanySchema),
    defaultValues: {
      name: "",
      email: "",
      website: "",
      student_quota: 0,
      partnership_status: "Active",
      admin_supervisor_id: null,
    },
  });

  const adminSupervisorId = useWatch({ control, name: "admin_supervisor_id" });
  const partnershipStatus = useWatch({ control, name: "partnership_status" });

  const fetchAdminOptions = useCallback(
    async ({ search: searchQuery }: { search: string; per_page?: number }): Promise<AsyncSelectOption[]> => {
      const q = searchQuery.toLowerCase().trim();
      return supervisorsList
        .filter((staff: CompanySupervisor) =>
          staff.role?.name?.toLowerCase().includes("admin perusahaan") &&
          (!q || (staff.full_name || staff.username || "").toLowerCase().includes(q))
        )
        .map((staff: CompanySupervisor) => ({
          value: String(staff.id),
          label: staff.full_name || staff.username || "Unknown Admin",
        }));
    },
    [supervisorsList]
  );

  // Populate company detail on query load
  useEffect(() => {
    if (companyDetail) {
      reset({
        name: companyDetail.name || "",
        email: companyDetail.email ?? "",
        website: companyDetail.website ?? "",
        student_quota: companyDetail.student_quota ?? 0,
        partnership_status: companyDetail.partnership_status ?? "Active",
        admin_supervisor_id: companyDetail.admin_supervisor_id ? Number(companyDetail.admin_supervisor_id) : null,
      });
    }
  }, [companyDetail, reset]);

  const onSubmit = async (data: UpdateSchoolCompanyInput) => {
    try {
      await updateCompanyMutation.mutateAsync({
        id: companyId,
        payload: {
          name: data.name.trim(),
          email: data.email?.trim() || undefined,
          website: data.website?.trim() || undefined,
          student_quota: Number(data.student_quota),
          partnership_status: data.partnership_status,
          admin_supervisor_id: data.admin_supervisor_id ? Number(data.admin_supervisor_id) : null,
        },
      });

      router.push("/dashboard/school/companies");
    } catch {
      // Global interceptor will handle error
    }
  };

  if (isDetailLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-teal-internity" />
        <span className="text-xs font-medium">Memuat data mitra perusahaan...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/companies">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Perusahaan: ${companyDetail?.name || ""}`}
          subtitle="Ubah informasi profil instansi/perusahaan, kuota penempatan, serta status kerjasama."
          backUrl="/dashboard/school/companies"
          icon={Building2}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-2">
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
                  <label className="text-sm font-bold text-navy-internity">
                    Status Kemitraan <span className="text-red-600">*</span>
                  </label>
                  <Select
                    value={partnershipStatus}
                    onChange={(e) => setValue("partnership_status", e.target.value)}
                    options={[
                      { value: "Active", label: "Perusahaan Aktif" },
                      { value: "Pending", label: "Pending" },
                      { value: "Expired", label: "Expired" },
                      { value: "Suspended", label: "Suspended" }
                    ]}
                    error={errors.partnership_status?.message}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <h4 className="text-sm font-bold text-navy-internity uppercase tracking-wider pb-2 border-b border-slate-200">
                Pengaturan Admin Perusahaan
              </h4>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <AsyncSelect
                    label="Pilih Admin Utama Perusahaan (Opsional)"
                    placeholder="Pilih Admin Perusahaan"
                    value={adminSupervisorId ? String(adminSupervisorId) : ""}
                    initialLabel={adminSupervisorLabel}
                    onChange={(val, opt) => {
                      setValue("admin_supervisor_id", val ? Number(val) : null);
                      if (opt) setSelectedAdminSupervisorLabel(opt.label);
                    }}
                    fetchOptions={fetchAdminOptions}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Hanya staf yang memiliki peran &quot;Admin Perusahaan&quot; yang akan muncul di pilihan ini.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/school/companies")}
                disabled={updateCompanyMutation.isPending}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  size="sm"
                  isLoading={updateCompanyMutation.isPending}
                  className="flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>

      </div>
    </PermissionGate>
  );
}