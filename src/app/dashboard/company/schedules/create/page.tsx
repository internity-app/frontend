"use client";

import React, { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, Save } from "lucide-react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import PermissionGate from "@/components/auth/PermissionGate";
import { branchCalendarOverrideSchema, BranchCalendarOverrideInput } from "@/schemas";
import { useCreateCompanyBranchOverrideMutation } from "@/hooks/mutations/useCompanyMutations";
import { useCompanyBranchesQuery } from "@/hooks/queries/useCompanyQueries";
import { useAuthStore } from "@/stores/useAuthStore";

export default function CreateBranchCalendarOverridePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const { hasPermission, user } = useAuthStore();
  const canCreate = hasPermission("schedules-override:create");

  const linkedCompanyId =
    user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const activeCompanyId = queryCompanyId ? Number(queryCompanyId) : linkedCompanyId;

  const backUrl = queryCompanyId
    ? `/dashboard/company/schedules?company_id=${queryCompanyId}`
    : "/dashboard/company/schedules";

  const createMutation = useCreateCompanyBranchOverrideMutation();

  const {
    control,
    handleSubmit,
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

  const onFormSubmit = async (formData: BranchCalendarOverrideInput) => {
    try {
      await createMutation.mutateAsync({
        company_branch_id: formData.company_branch_id,
        start_date: formData.start_date,
        end_date: formData.end_date,
        override_type: formData.override_type,
        notes: formData.notes || undefined,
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

  return (
    <PermissionGate canAccess={canCreate} redirectTo={backUrl}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Buat Pengecualian Kalender Cabang"
          subtitle="Atur hari libur operasional atau hari kerja khusus untuk cabang perusahaan."
          backUrl={backUrl}
          icon={Calendar}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm w-full">
          <form noValidate onSubmit={handleSubmit(onFormSubmit)} className="space-y-5">
            <Controller
              name="company_branch_id"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  label="Cabang Perusahaan *"
                  placeholder="Pilih atau cari cabang..."
                  fetchOptions={fetchBranches}
                  value={field.value?.toString() || ""}
                  onChange={(val) => field.onChange(val ? Number(val) : undefined)}
                  error={errors.company_branch_id?.message}
                />
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Controller
                name="start_date"
                control={control}
                render={({ field }) => (
                  <Input
                    type="date"
                    label="Tanggal Mulai *"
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
                    label="Tanggal Selesai *"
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
                  label="Tipe Pengecualian *"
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
                  label="Catatan / Keterangan (Opsional)"
                  {...field}
                  value={field.value || ""}
                  rows={3}
                  placeholder="Contoh: Libur Nasional / Cuti Bersama Perusahaan"
                  error={errors.notes?.message}
                />
              )}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push(backUrl)}
                disabled={createMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={createMutation.isPending}
                  className="gap-2 cursor-pointer"
                >
                  <Save size={16} />
                  Simpan Pengecualian
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
