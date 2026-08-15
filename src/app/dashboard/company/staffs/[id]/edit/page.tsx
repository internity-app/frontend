"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyStaffSchema, CompanyStaffInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Users, Save, X, Building2, ShieldAlert, UserCheck, RefreshCw, UserPlus } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { CompanySupervisor, CompanySupervisorPayload } from "@/types";
import { toast } from "@/lib/toast";
import { useCompanyBranchesQuery, useCompanyStaffDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyStaffMutation } from "@/hooks/mutations/useCompanyMutations";

export default function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const staffId = resolvedParams.id;

  const { hasPermission, hasRole, hasRoleType, isLoading: authLoading } = useAuth();
  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school");
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const [companyId, setCompanyId] = useState<number | string>(queryCompanyId || "");
  const [companyName, setCompanyName] = useState("");
  const [staffName, setStaffName] = useState("");

  const canUpdate = hasPermission("company-staffs:update");

  const { data: staffDetail, isLoading: isDetailLoading } = useCompanyStaffDetailQuery(staffId, !authLoading);
  const updateStaffMutation = useUpdateCompanyStaffMutation();

  const { data: branchesQueryResult } = useCompanyBranchesQuery(
    companyId ? { company_id: companyId } : undefined,
    !authLoading && Boolean(companyId)
  );

  const branches = branchesQueryResult?.data || [];

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyStaffInput>({
    resolver: zodResolver(companyStaffSchema),
    defaultValues: {
      full_name: "",
      username: "",
      email: "",
      password: "",
      company_branch_ids: [],
      position: "",
      phone: "",
    },
  });

  const watchedValues = useWatch({ control });
  const selectedBranchIds = watchedValues.company_branch_ids || [];

  useEffect(() => {
    if (staffDetail) {
      const data = staffDetail as CompanySupervisor;
      const compObj = data.company;
      const userObj = data.user;
      const compIdToUse = data.company_id || compObj?.id || queryCompanyId || "";

      (async () => {
        setCompanyId(compIdToUse);
        setCompanyName(compObj?.name || "");
        setValue("position", data.position || "");

        if (userObj) {
          setValue("full_name", userObj.full_name || "");
          setValue("username", userObj.username || "");
          setValue("email", userObj.email || "");
          setValue("phone", userObj.phone_number || "");
          setStaffName(userObj.full_name || userObj.username || "-");
        }
      })();

      const existingBranches = data.company_branches || [];
      if (Array.isArray(existingBranches)) {
        setValue("company_branch_ids", existingBranches.map((b) => Number(b.id)), { shouldValidate: true });
      }
    }
  }, [staffDetail, queryCompanyId, setValue]);

  const onSubmit = async (data: CompanyStaffInput) => {
    if (!staffId) return;

    try {
      const updatePayload: Partial<CompanySupervisorPayload> = {
        full_name: data.full_name,
        username: data.username,
        email: data.email,
        password: data.password ? data.password : undefined,
        phone: data.phone,
        position: data.position.trim(),
        company_branch_ids: data.company_branch_ids,
      };

      await updateStaffMutation.mutateAsync({
        id: staffId,
        payload: updatePayload,
      });

      router.push(`/dashboard/company/staffs${companyId ? `?company_id=${companyId}` : ""}`);
    } catch (err: unknown) {
      console.error("Gagal memperbarui data staf:", err);
    }
  };

  if (isDetailLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted gap-2">
        <RefreshCw size={24} className="animate-spin text-text-muted/70" />
        <span className="text-xs font-medium">Memuat data staf pembimbing...</span>
      </div>
    );
  }

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/staffs">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy">Pilih Perusahaan Mitra Terlebih Dahulu</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Silakan pilih perusahaan mitra yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/companies")}>
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/staffs">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Sunting Staf: ${staffName}`}
          subtitle="Ubah informasi akun pengguna, jabatan dan penugasan cabang untuk staf ini."
          backUrl={`/dashboard/company/staffs${companyId ? `?company_id=${companyId}` : ""}`}
          icon={Users}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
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
            {companyName && (
              <div className="p-3.5 rounded-xl border border-border bg-bg flex items-center justify-between">
                <div>
                  <span className="text-xs text-text-muted font-medium">Perusahaan Mitra:</span>
                  <p className="text-sm font-bold text-navy flex items-center gap-2 mt-0.5">
                    <Building2 size={16} className="text-primary" />
                    {companyName}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-2">
                  <UserPlus size={16} className="text-primary" />
                  Informasi Akun Pengguna
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Input
                    label="Nama Lengkap Staf Pembimbing *"
                    type="text"
                    {...register("full_name")}
                    error={errors.full_name?.message}
                    placeholder="Contoh: Budi Santoso, S.Kom."
                  />
                </div>

                <div>
                  <Input
                    label="Username Akun *"
                    type="text"
                    {...register("username", {
                      onChange: (e) => {
                        e.target.value = e.target.value.toLowerCase().replace(/\s+/g, "");
                      },
                    })}
                    error={errors.username?.message}
                    placeholder="Contoh: budi_pembimbing"
                  />
                </div>

                <div>
                  <Input
                    label="Alamat Email *"
                    type="email"
                    {...register("email")}
                    error={errors.email?.message}
                    placeholder="budi@perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Nomor Telepon / WhatsApp"
                    type="text"
                    {...register("phone")}
                    error={errors.phone?.message}
                    placeholder="081234567890"
                  />
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="Ubah Password Akun (Opsional)"
                    type="password"
                    {...register("password")}
                    error={errors.password?.message}
                    placeholder="Minimal 8 karakter. Kosongkan jika tidak ingin mengubah password."
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border">
              <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider border-b border-border pb-2 flex items-center gap-2">
                <UserCheck size={16} className="text-text-muted" />
                Jabatan & Penugasan Cabang
              </h4>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Jabatan / Position *"
                    type="text"
                    {...register("position")}
                    error={errors.position?.message}
                    placeholder="cth. Pembimbing Lapangan / HRD Staff"
                  />
                </div>

                {branches.length > 0 && (
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-sm font-bold text-navy flex flex-col">
                      Penugasan Cabang Perusahaan *
                      {errors.company_branch_ids && (
                        <span className="text-xs text-danger mt-1 font-normal">{errors.company_branch_ids.message}</span>
                      )}
                    </label>
                    <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl border ${errors.company_branch_ids ? 'border-danger bg-danger/5' : 'border-border bg-bg'}`}>
                      {branches.map((b) => {
                        const bId = Number(b.id);
                        const isChecked = selectedBranchIds.includes(bId);
                        return (
                          <label key={bId} className="flex items-center gap-2 text-xs font-medium text-navy cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                let newArr;
                                if (e.target.checked) {
                                  newArr = [...selectedBranchIds, bId];
                                } else {
                                  newArr = selectedBranchIds.filter((idx) => idx !== bId);
                                }
                                setValue("company_branch_ids", newArr, { shouldValidate: true });
                              }}
                              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                            />
                            <span>{b.name || `Cabang ${bId}`}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/company/staffs${companyId ? `?company_id=${companyId}` : ""}`)}
                disabled={updateStaffMutation.isPending}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <X size={14} />
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                isLoading={updateStaffMutation.isPending}
                className="flex items-center gap-1.5 shadow-sm cursor-pointer"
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