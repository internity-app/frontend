"use client";

import React, { use, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, Loader2 } from "lucide-react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import PermissionGate from "@/components/auth/PermissionGate";
import { branchCalendarOverrideSchema, BranchCalendarOverrideInput } from "@/schemas";
import { useCompanyBranchOverrideDetailQuery, useCompanyBranchesQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyBranchOverrideMutation } from "@/hooks/mutations/useCompanyMutations";
import { useAuthStore } from "@/stores/useAuthStore";

export default function EditBranchCalendarOverridePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const { hasPermission, user } = useAuthStore();
  const canUpdate = hasPermission("schedules-override:update");

  const linkedCompanyId =
    user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const activeCompanyId = queryCompanyId ? Number(queryCompanyId) : linkedCompanyId;

  const backUrl = queryCompanyId
    ? `/dashboard/company/schedules?company_id=${queryCompanyId}`
    : "/dashboard/company/schedules";

  const { data: overrideData, isLoading } = useCompanyBranchOverrideDetailQuery(id);
  const updateMutation = useUpdateCompanyBranchOverrideMutation();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BranchCalendarOverrideInput>({
    resolver: zodResolver(branchCalendarOverrideSchema),
    defaultValues: {
      company_branch_id: undefined,
      start_date: "",
      end_date: "",
      override_type: "Holiday",
      notes: "",
    },
  });

  const startDate = useWatch({ control, name: "start_date" });

  useEffect(() => {
    if (overrideData) {
      reset({
        company_branch_id: overrideData.company_branch_id,
        start_date: overrideData.start_date || "",
        end_date: overrideData.end_date || "",
        override_type: (overrideData.override_type as "Holiday" | "Workday") || "Holiday",
        notes: overrideData.notes || "",
      });
    }
  }, [overrideData, reset]);

  const onFormSubmit = async (formData: BranchCalendarOverrideInput) => {
    try {
      await updateMutation.mutateAsync({
        id: Number(id),
        payload: {
          company_branch_id: formData.company_branch_id,
          start_date: formData.start_date,
          end_date: formData.end_date,
          override_type: formData.override_type,
          notes: formData.notes || undefined,
        },
      });
      router.push(backUrl);
    } catch {
      // Error handled by mutation
    }
  };

  const { data: branchesData } = useCompanyBranchesQuery(
    activeCompanyId ? { company_id: activeCompanyId, per_page: 20 } : { per_page: 20 }
  );
  const branches = useMemo(() => branchesData?.data || [], [branchesData?.data]);

  const fetchBranches = async ({ search: query }: { search: string }) => {
    const q = query.toLowerCase();
    const filtered = query
      ? branches.filter((b) => b.name.toLowerCase().includes(q))
      : branches;
    return filtered.map((b) => ({
      label: b.name,
      value: b.id.toString(),
    }));
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo={backUrl}>
      <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Pengecualian Cabang"
          subtitle="Perbarui konfigurasi hari libur atau hari kerja khusus untuk kantor cabang."
          backUrl={backUrl}
          icon={Calendar}
        />

        {!overrideData ? (
          <div className="bg-white border border-border rounded-lg p-10 text-center shadow-xs">
            <p className="text-navy font-bold mb-2">Data Pengecualian Tidak Ditemukan</p>
            <p className="text-sm text-text-muted mb-4">
              Pengecualian cabang dengan ID ini tidak dapat ditemukan atau telah dihapus.
            </p>
            <Button variant="solid" size="sm" onClick={() => router.push(backUrl)}>
              Kembali ke Daftar
            </Button>
          </div>
        ) : (
          <div className="bg-white border border-border/80 rounded-lg p-6 shadow-xs">
            <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
              <Controller
                name="company_branch_id"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    label="Cabang Perusahaan"
                    placeholder="Cari cabang..."
                    fetchOptions={fetchBranches}
                    value={field.value?.toString() || ""}
                    onChange={(val) => field.onChange(val ? Number(val) : undefined)}
                    initialLabel={overrideData.branch_name}
                    error={errors.company_branch_id?.message}
                  />
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Controller
                  name="start_date"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="date"
                      label="Tanggal Mulai"
                      {...field}
                      error={errors.start_date?.message}
                    />
                  )}
                />
                <Controller
                  name="end_date"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="date"
                      label="Tanggal Selesai"
                      min={startDate || ""}
                      {...field}
                      error={errors.end_date?.message}
                    />
                  )}
                />
              </div>

              <Controller
                name="override_type"
                control={control}
                render={({ field }) => (
                  <Select
                    label="Tipe Pengecualian"
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: "Holiday", label: "Hari Libur (Holiday)" },
                      { value: "Workday", label: "Hari Kerja Khusus (Workday)" },
                    ]}
                    error={errors.override_type?.message}
                  />
                )}
              />

              <Controller
                name="notes"
                control={control}
                render={({ field }) => (
                  <Textarea
                    label="Catatan"
                    {...field}
                    value={field.value || ""}
                    rows={3}
                    placeholder="Contoh: Libur Nasional / Acara Perusahaan"
                    error={errors.notes?.message}
                  />
                )}
              />

              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.push(backUrl)}
                  disabled={updateMutation.isPending}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={updateMutation.isPending}
                  disabled={updateMutation.isPending}
                >
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}