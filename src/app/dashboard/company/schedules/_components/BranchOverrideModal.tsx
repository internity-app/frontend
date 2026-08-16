import React, { useEffect } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { BranchOverride, StoreBranchCalendarOverridePayload, QueryParams } from "@/types";
import { branchCalendarOverrideSchema, BranchCalendarOverrideInput } from "@/schemas";
import { companyService } from "@/services";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  data: BranchOverride | null;
  onSubmit: (data: StoreBranchCalendarOverridePayload) => void;
  isPending: boolean;
  activeCompanyId?: number;
}

export function BranchOverrideModal({ isOpen, onClose, data, onSubmit, isPending, activeCompanyId }: Props) {
  const isEdit = !!data;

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

  // Watch start_date so we can enforce end_date >= start_date if needed visually
  const startDate = useWatch({ control, name: "start_date" });

  useEffect(() => {
    if (isOpen) {
      if (data) {
        reset({
          company_branch_id: data.company_branch_id,
          start_date: data.start_date,
          end_date: data.end_date,
          override_type: data.override_type as "Holiday" | "Workday",
          notes: data.notes || "",
        });
      } else {
        reset({
          company_branch_id: undefined,
          start_date: "",
          end_date: "",
          override_type: "Holiday",
          notes: "",
        });
      }
    }
  }, [isOpen, data, reset]);

  const onFormSubmit = (formData: BranchCalendarOverrideInput) => {
    onSubmit({
      company_branch_id: formData.company_branch_id,
      start_date: formData.start_date,
      end_date: formData.end_date,
      override_type: formData.override_type,
      notes: formData.notes || undefined,
    });
  };

  const fetchBranches = async (params: { search: string; per_page?: number }) => {
    const apiParams: QueryParams = { ...params, per_page: params.per_page || 20 };
    if (activeCompanyId) {
      apiParams.company_id = activeCompanyId;
    }
    const res = await companyService.getBranches(apiParams);
    return (res.data?.data || []).map((b) => ({
      label: b.name,
      value: b.id.toString(),
    }));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Edit Pengecualian Cabang" : "Buat Pengecualian Cabang"}
      size="md"
    >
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
              initialLabel={data?.branch_name}
              error={errors.company_branch_id?.message}
            />
          )}
        />

        <div className="grid grid-cols-2 gap-4">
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

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
            Batal
          </Button>
          <Button type="submit" variant="solid" isLoading={isPending} disabled={isPending}>
            {isEdit ? "Simpan Perubahan" : "Buat Pengecualian"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
