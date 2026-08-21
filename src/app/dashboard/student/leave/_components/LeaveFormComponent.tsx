"use client";

import React, { useEffect } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { leaveSchema, LeaveFormData } from "@/schemas/leaveSchema";
import { useCreateLeaveMutation, useUpdateLeaveMutation } from "@/hooks/mutations/useLeaveMutations";
import { Leave } from "@/types/attendance";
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
    reset,
    formState: { errors },
  } = useForm<LeaveFormData>({
    resolver: zodResolver(leaveSchema),
    defaultValues: {
      leave_type: "Permission",
      start_date: "",
      end_date: "",
      reason: "",
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        leave_type: (initialData.leave_type === "Sick" || initialData.leave_type === "Permission" || initialData.leave_type === "Other") ? initialData.leave_type : "Permission",
        start_date: initialData.start_date,
        end_date: initialData.end_date,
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center justify-center gap-2 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-checked:bg-primary/5 has-checked:border-primary">
              <input type="radio" value="Sick" className="hidden" {...register("leave_type")} />
              <span className="text-sm font-medium">Sakit</span>
            </label>
            <label className="flex items-center justify-center gap-2 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-checked:bg-primary/5 has-checked:border-primary">
              <input type="radio" value="Permission" className="hidden" {...register("leave_type")} />
              <span className="text-sm font-medium">Izin</span>
            </label>
            <label className="flex items-center justify-center gap-2 p-3 border border-border rounded-lg cursor-pointer hover:bg-bg transition-colors has-checked:bg-primary/5 has-checked:border-primary">
              <input type="radio" value="Other" className="hidden" {...register("leave_type")} />
              <span className="text-sm font-medium">Lainnya</span>
            </label>
          </div>
          {errors.leave_type && <p className="text-xs text-danger mt-1">{errors.leave_type.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Tanggal Mulai"
            type="date"
            error={errors.start_date?.message}
            {...register("start_date")}
          />
          <Input
            label="Tanggal Selesai"
            type="date"
            error={errors.end_date?.message}
            {...register("end_date")}
          />
        </div>

        <Textarea
          label="Alasan Ketidakhadiran"
          placeholder="Tuliskan alasan detail Anda..."
          rows={3}
          error={errors.reason?.message}
          {...register("reason")}
        />

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-navy">Lampiran Surat Bukti (Opsional)</label>
          <input 
            type="file" 
            accept="image/*,.pdf"
            className="w-full text-sm text-text-muted border border-border rounded-lg p-2"
            {...register("proof_file")}
          />
          {errors.proof_file && <p className="text-xs text-danger">{errors.proof_file.message as string}</p>}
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
