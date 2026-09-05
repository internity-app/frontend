"use client";

import React, { useEffect } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { leaveSchema, LeaveFormData } from "@/schemas/leaveSchema";
import { useCreateLeaveMutation, useUpdateLeaveMutation } from "@/hooks/mutations/useLeaveMutations";
import { Leave } from "@/types";
import { useRouter } from "next/navigation";
import { Loader2, FileText } from "lucide-react";

interface LeaveFormComponentProps {
  initialData?: Leave | null;
}

import SubpageHeader from "@/components/ui/SubpageHeader";

export function LeaveFormComponent({ initialData }: LeaveFormComponentProps) {
  const isEdit = !!initialData;
  const router = useRouter();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<LeaveFormData>({
    resolver: zodResolver(leaveSchema),
    defaultValues: {
      leave_type: "Permission",
      start_date: "",
      end_date: "",
      start_time: "",
      end_time: "",
      reason: "",
    },
  });

  const selectedLeaveType = useWatch({ control, name: "leave_type" });
  const startDate = useWatch({ control, name: "start_date" });

  const isSingleDay = ["HalfDay", "LateArrival", "EarlyLeave"].includes(selectedLeaveType);
  const isTimed = ["LateArrival", "EarlyLeave"].includes(selectedLeaveType);

  useEffect(() => {
    if (isSingleDay && startDate) {
      setValue("end_date", startDate, { shouldValidate: true });
    }
  }, [isSingleDay, startDate, setValue]);

  useEffect(() => {
    if (initialData) {
      const validTypes = ["Sick", "Permission", "Emergency", "HalfDay", "LateArrival", "EarlyLeave", "Compensation", "Dispensation"];
      reset({
        leave_type: validTypes.includes(initialData.leave_type) ? (initialData.leave_type as LeaveFormData["leave_type"]) : "Permission",
        start_date: initialData.start_date,
        end_date: initialData.end_date,
        start_time: initialData.start_time || "",
        end_time: initialData.end_time || "",
        reason: initialData.reason,
      });
    } else {
      reset();
    }
  }, [initialData, reset]);

  const createMutation = useCreateLeaveMutation();
  const updateMutation = useUpdateLeaveMutation(initialData?.id || 0);

  const onSubmit = (data: LeaveFormData) => {
    const formData = new FormData();
    formData.append("leave_type", data.leave_type);
    formData.append("start_date", data.start_date);
    formData.append("end_date", data.end_date);
    if (data.start_time) {
      formData.append("start_time", data.start_time);
    }
    if (data.end_time) {
      formData.append("end_time", data.end_time);
    }
    formData.append("reason", data.reason);
    
    if (data.proof_file && data.proof_file[0]) {
      formData.append("proof_file", data.proof_file[0]);
    }

    if (isEdit) {
      updateMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/student/leave");
        },
      });
    } else {
      createMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/student/leave");
        },
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <SubpageHeader
        title={isEdit ? "Edit Pengajuan Izin/Sakit" : "Buat Pengajuan Izin/Sakit"}
        subtitle="Isi form di bawah ini dengan detail ketidakhadiran Anda."
        backUrl="/dashboard/student/leave"
        icon={FileText}
      />

      <div className="rounded-lg border border-border bg-white p-6 shadow-sm w-full">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-navy uppercase tracking-wider">Tipe Izin</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { value: "Sick", label: "Sakit" },
              { value: "Permission", label: "Izin" },
              { value: "Emergency", label: "Keperluan Mendesak" },
              { value: "HalfDay", label: "Setengah Hari" },
              { value: "LateArrival", label: "Datang Terlambat" },
              { value: "EarlyLeave", label: "Pulang Cepat" },
              { value: "Compensation", label: "Kompensasi" },
              { value: "Dispensation", label: "Dispensasi" },
            ].map((option) => (
              <label 
                key={option.value}
                className="flex items-center justify-center text-center gap-2 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-checked:bg-primary/5 has-checked:border-primary"
              >
                <input type="radio" value={option.value} className="hidden" {...register("leave_type")} />
                <span className="text-xs font-semibold">{option.label}</span>
              </label>
            ))}
          </div>
          {errors.leave_type && <p className="text-xs text-danger mt-1">{errors.leave_type.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Tanggal Mulai"
            type="date"
            error={errors.start_date?.message}
            {...register("start_date")}
          />
          <Input
            label={isSingleDay ? "Tanggal Selesai (1 Hari)" : "Tanggal Selesai"}
            type="date"
            readOnly={isSingleDay}
            className={isSingleDay ? "bg-bg cursor-not-allowed text-text-muted" : ""}
            error={errors.end_date?.message}
            {...register("end_date")}
          />
        </div>

        {isTimed && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-150">
            <Input
              label="Jam Mulai"
              type="time"
              error={errors.start_time?.message}
              {...register("start_time")}
            />
            <Input
              label="Jam Selesai"
              type="time"
              error={errors.end_time?.message}
              {...register("end_time")}
            />
          </div>
        )}

        <Textarea
          label="Alasan Ketidakhadiran"
          placeholder="Tuliskan alasan detail Anda..."
          rows={3}
          error={errors.reason?.message}
          {...register("reason")}
        />

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-navy">Lampiran Surat Bukti (Opsional)</label>
          <Input 
            type="file" 
            accept="image/*,.pdf"
            {...register("proof_file")}
          />
          {errors.proof_file?.message && <p className="text-xs text-danger">{errors.proof_file.message}</p>}
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-border mt-8">
          <Button type="button" variant="outline" onClick={() => router.push("/dashboard/student/leave")} disabled={isPending}>
            Batal
          </Button>
          <Button type="submit" disabled={isPending} className="min-w-30">
            {isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                Menyimpan...
              </span>
            ) : (
              isEdit ? "Simpan Perubahan" : "Buat Pengajuan"
            )}
          </Button>
        </div>
        </form>
      </div>
    </div>
  );
}
