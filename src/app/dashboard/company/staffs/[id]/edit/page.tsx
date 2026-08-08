"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyStaffSchema, CompanyStaffInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Users, Save, X, Building2, ShieldAlert, UserCheck, RefreshCw } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { CompanyBranch, CompanySupervisor } from "@/types";
import { toast } from "@/lib/toast";
import { useCompanyBranchesQuery, useCompanyStaffDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyStaffMutation } from "@/hooks/mutations/useCompanyMutations";

export default function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const staffId = resolvedParams.id;

  const { hasPermission, hasRole, hasRoleType, isLoading: authLoading } = useAuth();
  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school");
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const [companyId, setCompanyId] = useState<number | string>(queryCompanyId || "");
  const [companyName, setCompanyName] = useState("");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");

  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);
  const canUpdate = hasPermission("company-staffs:update");

  const { data: staffDetail, isLoading: isDetailLoading } = useCompanyStaffDetailQuery(staffId, !authLoading);
  const updateStaffMutation = useUpdateCompanyStaffMutation();

  const { data: branchesQueryResult } = useCompanyBranchesQuery(
    companyId ? { company_id: companyId } : undefined,
    !authLoading && Boolean(companyId)
  );

  const branches = (branchesQueryResult?.data || []) as CompanyBranch[];

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyStaffInput>({
    resolver: zodResolver(companyStaffSchema),
    defaultValues: {
      user_id: "",
      branch_id: "",
      position: "",
      department: "",
      employee_number: "",
      is_active: true,
    },
  });

  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Edit Staf Pembimbing");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (staffDetail) {
      const data = staffDetail as CompanySupervisor;
      const compObj = data.company;
      const userObj = data.user;
      const compIdToUse = data.company_id || compObj?.id || queryCompanyId || "";

      setCompanyId(compIdToUse);
      setCompanyName(compObj?.name || "");
      setValue("position", data.position || "");

      setStaffName(
        data.full_name ||
          data.username ||
          "-"
      );
      setStaffEmail(data.email || "-");

      const existingBranches = data.company_branches || [];
      if (Array.isArray(existingBranches)) {
        setSelectedBranchIds(existingBranches.map((b) => Number(b.id)));
      }
    }
  }, [staffDetail, queryCompanyId, setValue]);

  const onSubmit = async (data: CompanyStaffInput) => {
    if (!staffId) return;

    try {
      const updatePayload: Record<string, unknown> = {
        position: data.position.trim(),
        company_branch_ids: selectedBranchIds,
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
          subtitle="Ubah informasi jabatan dan penugasan cabang untuk staf ini."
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
            <div className="p-4 rounded-xl border border-border bg-bg flex flex-wrap gap-4 items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted uppercase tracking-wider">Nama Staf & Email</p>
                <p className="text-sm font-bold text-navy">{staffName}</p>
                <p className="text-xs text-text-muted">{staffEmail}</p>
              </div>
              {companyName && (
                <div className="text-right">
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider">Perusahaan Mitra</p>
                  <p className="text-sm font-semibold text-navy flex items-center gap-1 justify-end">
                    <Building2 size={14} className="text-text-muted" />
                    {companyName}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-2">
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
                    <label className="text-sm font-bold text-navy">
                      Penugasan Cabang (Opsional - Kosongkan jika berlaku di seluruh cabang)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl border border-border bg-bg">
                      {branches.map((b) => {
                        const bId = Number(b.id);
                        const isChecked = selectedBranchIds.includes(bId);
                        return (
                          <label key={bId} className="flex items-center gap-2 text-xs font-medium text-navy cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedBranchIds([...selectedBranchIds, bId]);
                                } else {
                                  setSelectedBranchIds(selectedBranchIds.filter((idx) => idx !== bId));
                                }
                              }}
                              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                            />
                            <span>{(b.name as string) || `Cabang ${bId}`}</span>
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