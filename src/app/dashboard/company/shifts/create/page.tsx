"use client";

import React, { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyShiftSchema, CompanyShiftInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Save, Clock, ShieldAlert } from "lucide-react";
import { CompanyBranch } from "@/types";
import { toast } from "@/lib/toast";
import PermissionGate from "@/components/auth/PermissionGate";
import { useCompanyBranchesQuery } from "@/hooks/queries/useCompanyQueries";
import { useCreateCompanyShiftMutation } from "@/hooks/mutations/useCompanyMutations";

export default function CreateShiftPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");

  const companyId =
    isSchoolManagement && queryCompanyId
      ? Number(queryCompanyId)
      : Number(
          user?.company_id ||
            user?.profile?.company_id ||
            user?.company_supervisor?.company_id
        ) || undefined;

  const canCreate = hasPermission("work-schedules:create");
  const createShiftMutation = useCreateCompanyShiftMutation();

  const { data: branchesQueryResult } = useCompanyBranchesQuery(
    companyId ? { company_id: companyId } : undefined,
    !authLoading && Boolean(companyId)
  );

  const branches = React.useMemo(() => branchesQueryResult?.data || [], [branchesQueryResult]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyShiftInput>({
    resolver: zodResolver(companyShiftSchema),
    defaultValues: {
      name: "",
      company_branch_id: 0,
      check_in_start: "07:00",
      check_in_end: "09:00",
      check_out_start: "16:00",
      check_out_end: "19:00",
      late_after: "08:15",
      is_monday: true,
      is_tuesday: true,
      is_wednesday: true,
      is_thursday: true,
      is_friday: true,
      is_saturday: false,
      is_sunday: false,
      is_active: true,
    },
  });

  const watchedValues = useWatch({ control });
  const selectedBranchId = watchedValues.company_branch_id;

  useEffect(() => {
    if (branches.length > 0 && !selectedBranchId) {
      setValue("company_branch_id", branches[0].id);
    }
  }, [branches, setValue, selectedBranchId]);

  const onSubmit = async (data: CompanyShiftInput) => {
    if (data.check_in_start >= data.check_in_end) {
      toast.error("Jam mulai check-in harus sebelum jam selesai check-in.");
      return;
    }
    if (data.check_out_start >= data.check_out_end) {
      toast.error("Jam mulai check-out harus sebelum jam selesai check-out.");
      return;
    }

    try {
      const payload: Record<string, string | number | boolean | null | undefined | string[]> = {
        company_branch_id: Number(data.company_branch_id),
        name: data.name.trim(),
        check_in_start: data.check_in_start,
        check_in_end: data.check_in_end,
        check_out_start: data.check_out_start,
        check_out_end: data.check_out_end,
        late_after: data.late_after,
        is_active: data.is_active,
        is_monday: data.is_monday,
        is_tuesday: data.is_tuesday,
        is_wednesday: data.is_wednesday,
        is_thursday: data.is_thursday,
        is_friday: data.is_friday,
        is_saturday: data.is_saturday,
        is_sunday: data.is_sunday,
      };

      await createShiftMutation.mutateAsync(payload);
      router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts");
    } catch (err: unknown) {
      console.error("Gagal mendaftarkan shift:", err);
    }
  };

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/shifts">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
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
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/shifts">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Formulir Pendaftaran Shift Kerja"
          subtitle="Atur jam masuk, jam pulang, dan toleransi keterlambatan jam kerja magang."
          backUrl={isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts"}
          icon={Clock}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm w-full">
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
              <div className="space-y-1.5 w-full">
                <Select
                  id="company_branch_id"
                  label="Pilih Kantor Cabang *"
                  value={watchedValues.company_branch_id ? String(watchedValues.company_branch_id) : ""}
                  onChange={(e) => setValue("company_branch_id", Number(e.target.value))}
                  options={[
                    { value: "", label: "-- Pilih Kantor Cabang --" },
                    ...branches.map((b: CompanyBranch) => ({ value: String(b.id), label: b.name })),
                  ]}
                  error={errors.company_branch_id?.message}
                />
              </div>

              <Input
                label="Nama Shift Kerja *"
                id="name"
                {...register("name")}
                error={errors.name?.message}
                placeholder="e.g. Shift Pagi / Siang / Full Time"
              />

              <Input
                label="Jam Mulai Check-in *"
                id="checkInStart"
                type="time"
                {...register("check_in_start")}
                error={errors.check_in_start?.message}
              />

              <Input
                label="Jam Selesai Check-in *"
                id="checkInEnd"
                type="time"
                {...register("check_in_end")}
                error={errors.check_in_end?.message}
              />

              <Input
                label="Jam Mulai Check-out *"
                id="checkOutStart"
                type="time"
                {...register("check_out_start")}
                error={errors.check_out_start?.message}
              />

              <Input
                label="Jam Selesai Check-out *"
                id="checkOutEnd"
                type="time"
                {...register("check_out_end")}
                error={errors.check_out_end?.message}
              />

              <Input
                label="Toleransi Telat (Batas Check-in Normal) *"
                id="lateAfter"
                type="time"
                {...register("late_after")}
                error={errors.late_after?.message}
              />

              <div className="flex items-center gap-2 pt-6">
                <input
                  id="isActive"
                  type="checkbox"
                  checked={!!watchedValues.is_active}
                  onChange={(e) => setValue("is_active", e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor="isActive" className="text-sm font-semibold uppercase tracking-wider text-text-muted cursor-pointer">
                  Aktifkan Pola Shift Ini
                </label>
              </div>

              <div className="sm:col-span-2 border-t border-border pt-5 space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Pilih Hari Kerja Aktif
                </label>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
                  {[
                    { label: "Senin", key: "is_monday" },
                    { label: "Selasa", key: "is_tuesday" },
                    { label: "Rabu", key: "is_wednesday" },
                    { label: "Kamis", key: "is_thursday" },
                    { label: "Jumat", key: "is_friday" },
                    { label: "Sabtu", key: "is_saturday" },
                    { label: "Minggu", key: "is_sunday" },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2.5 p-2 rounded-lg border border-border bg-bg hover:bg-bg transition cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={watchedValues[item.key as keyof CompanyShiftInput] as boolean}
                        onChange={(e) => setValue(item.key as keyof CompanyShiftInput, e.target.checked)}
                        className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                      />
                      <span className="text-sm text-navy font-medium">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts")}
                disabled={createShiftMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                className="flex items-center gap-1.5 cursor-pointer"
                isLoading={createShiftMutation.isPending}
              >
                <Save size={14} />
                Daftarkan Shift Kerja
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
