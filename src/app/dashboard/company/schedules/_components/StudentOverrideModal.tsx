import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import { ScheduleDay, StoreStudentOverridePayload } from "@/types";
import { studentScheduleOverrideSchema, StudentScheduleOverrideInput } from "@/schemas";
import { companyService } from "@/services";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  placementId: number;
  data: ScheduleDay | null;
  onSubmit: (data: StoreStudentOverridePayload) => void;
  isPending: boolean;
}

export function StudentOverrideModal({ isOpen, onClose, placementId, data, onSubmit, isPending }: Props) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentScheduleOverrideInput>({
    resolver: zodResolver(studentScheduleOverrideSchema),
    defaultValues: {
      internship_placement_id: undefined,
      schedule_date: "",
      work_schedule_id: undefined,
      notes: "",
    },
  });

  useEffect(() => {
    if (isOpen && data) {
      reset({
        internship_placement_id: placementId,
        schedule_date: data.date,
        work_schedule_id: data.work_schedule?.id || undefined,
        notes: data.notes || "",
      });
    }
  }, [isOpen, data, placementId, reset]);

  const onFormSubmit = (formData: StudentScheduleOverrideInput) => {
    onSubmit({
      internship_placement_id: formData.internship_placement_id,
      schedule_date: formData.schedule_date,
      work_schedule_id: formData.work_schedule_id,
      notes: formData.notes || undefined,
    });
  };

  const fetchWorkSchedules = async (params: { search: string; per_page?: number }) => {
    const res = await companyService.getShifts({ ...params, per_page: params.per_page || 20 });
    return (res.data?.data || []).map((s) => ({
      label: `${s.name} (${s.check_in_start}-${s.check_out_end})`,
      value: s.id.toString(),
    }));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Override Jadwal Siswa"
      size="md"
    >
      <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        {/* Hidden inputs to pass validation for placement and date */}
        <input type="hidden" {...control.register("internship_placement_id")} />
        <input type="hidden" {...control.register("schedule_date")} />

        <div>
          <label className="block text-sm font-bold text-navy mb-1">Tanggal</label>
          <Input type="text" value={data?.date || ""} disabled className="bg-gray-50" />
        </div>

        <Controller
          name="work_schedule_id"
          control={control}
          render={({ field }) => (
            <AsyncSelect
              label="Shift / Jadwal Baru"
              placeholder="Cari jadwal kerja..."
              fetchOptions={fetchWorkSchedules}
              value={field.value?.toString() || ""}
              onChange={(val) => field.onChange(val ? Number(val) : undefined)}
              initialLabel={data?.work_schedule ? `${data.work_schedule.name} (${data.work_schedule.check_in_start}-${data.work_schedule.check_out_end})` : ""}
              error={errors.work_schedule_id?.message}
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
              placeholder="Alasan override (opsional)"
              error={errors.notes?.message}
            />
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
            Batal
          </Button>
          <Button type="submit" variant="solid" isLoading={isPending} disabled={isPending}>
            Simpan Override
          </Button>
        </div>
      </form>
    </Modal>
  );
}
