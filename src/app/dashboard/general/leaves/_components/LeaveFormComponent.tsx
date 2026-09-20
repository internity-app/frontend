"use client";

import React, { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { leaveSchema, LeaveFormData } from "@/schemas/student/leaveSchema";
import { useCreateLeaveMutation, useUpdateLeaveMutation } from "@/hooks/mutations/student/leavesMutations";
import { Leave } from "@/types";
import { useRouter } from "next/navigation";
import { FileText, Calendar, Clock, AlertCircle, ExternalLink } from "lucide-react";
import { getStorageUrl } from "@/lib/utils";

import AsyncSelect from "@/components/ui/AsyncSelect";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePlacementOptionsFetcher } from '@/hooks/queries/school/placementsQueries';

interface LeaveFormComponentProps {
  initialData?: Leave | null;
}

const LEAVE_TYPE_OPTIONS = [
  { value: "Permission", label: "Izin Tidak Masuk" },
  { value: "Sick", label: "Sakit" },
  { value: "Emergency", label: "Keperluan Mendesak" },
  { value: "HalfDay", label: "Setengah Hari" },
  { value: "LateArrival", label: "Datang Terlambat" },
  { value: "EarlyLeave", label: "Pulang Cepat" },
  { value: "Compensation", label: "Kompensasi Jam PKL" },
  { value: "Dispensation", label: "Dispensasi Tugas Sekolah" },
];

export function LeaveFormComponent({ initialData }: LeaveFormComponentProps) {
  const isEdit = Boolean(initialData);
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
  const placementId = useWatch({ control, name: "internship_placement_id" });

  const { hasRoleType } = useAuthStore();
  const isStudent = hasRoleType("Student");

  const fetchPlacementOptions = usePlacementOptionsFetcher({ status: "Active" });
  const [placementLabel, setPlacementLabel] = useState<string>(
    initialData?.internship_placement_id ? `Penempatan #${initialData.internship_placement_id}` : ""
  );

  const isSingleDay = ["HalfDay", "LateArrival", "EarlyLeave"].includes(selectedLeaveType);
  const isTimed = ["LateArrival", "EarlyLeave"].includes(selectedLeaveType);

  useEffect(() => {
    if (isSingleDay && startDate) {
      setValue("end_date", startDate, { shouldValidate: true });
    }
  }, [isSingleDay, startDate, setValue]);

  useEffect(() => {
    if (initialData) {
      const validTypes = [
        "Sick",
        "Permission",
        "Emergency",
        "HalfDay",
        "LateArrival",
        "EarlyLeave",
        "Compensation",
        "Dispensation",
      ];
      reset({
        leave_type: validTypes.includes(initialData.leave_type)
          ? (initialData.leave_type as LeaveFormData["leave_type"])
          : "Permission",
        start_date: initialData.start_date || "",
        end_date: initialData.end_date || "",
        start_time: initialData.start_time || "",
        end_time: initialData.end_time || "",
        reason: initialData.reason || "",
        internship_placement_id: initialData.internship_placement_id,
      });
    } else {
      reset({
        leave_type: "Permission",
        start_date: "",
        end_date: "",
        start_time: "",
        end_time: "",
        reason: "",
        internship_placement_id: undefined,
      });
    }
  }, [initialData, reset]);

  const createMutation = useCreateLeaveMutation();
  const updateMutation = useUpdateLeaveMutation();
  const isPending = createMutation.isPending || updateMutation.isPending;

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

    if (data.internship_placement_id) {
      formData.append("internship_placement_id", data.internship_placement_id.toString());
    }

    const file = (data.attachment_file && data.attachment_file[0]) || (data.proof_file && data.proof_file[0]);
    if (file) {
      formData.append("attachment_file", file);
    }

    if (isEdit) {
      updateMutation.mutate({ id: initialData?.id || 0, payload: formData }, {
        onSuccess: () => {
          router.push("/dashboard/general/leaves");
        },
      });
    } else {
      createMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/general/leaves");
        },
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-4">
        {!isStudent && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Penempatan Siswa <span className="text-red-600">*</span>
            </label>
            <AsyncSelect
              placeholder="Cari & pilih penempatan siswa..."
              value={placementId?.toString() || ""}
              initialLabel={placementLabel}
              onChange={(val, opt) => {
                setValue("internship_placement_id", val ? Number(val) : undefined, { shouldValidate: true });
                setPlacementLabel(opt?.label || "");
              }}
              fetchOptions={fetchPlacementOptions}
              error={errors.internship_placement_id?.message}
            />
            <p className="text-[11px] text-slate-500 mt-1">Wajib diisi karena Anda bukan pemohon langsung (siswa).</p>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Tipe Izin / Dispensasi
          </label>
          <Select
            options={LEAVE_TYPE_OPTIONS}
            {...register("leave_type")}
            error={errors.leave_type?.message}
            disabled={isPending}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Tanggal Mulai
            </label>
            <Input
              type="date"
              icon={<Calendar size={16} className="text-slate-500" />}
              {...register("start_date")}
              error={errors.start_date?.message}
              disabled={isPending}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Tanggal Selesai
            </label>
            <Input
              type="date"
              icon={<Calendar size={16} className="text-slate-500" />}
              {...register("end_date")}
              error={errors.end_date?.message}
              disabled={isPending || isSingleDay}
            />
            {isSingleDay && (
              <p className="text-xs text-slate-500 mt-1">
                Otomatis sama dengan tanggal mulai untuk tipe izin ini.
              </p>
            )}
          </div>
        </div>

        {isTimed && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Jam Mulai
              </label>
              <Input
                type="time"
                icon={<Clock size={16} className="text-slate-500" />}
                {...register("start_time")}
                error={errors.start_time?.message}
                disabled={isPending}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Jam Selesai
              </label>
              <Input
                type="time"
                icon={<Clock size={16} className="text-slate-500" />}
                {...register("end_time")}
                error={errors.end_time?.message}
                disabled={isPending}
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Alasan / Keterangan Izin
          </label>
          <Textarea
            rows={4}
            placeholder="Jelaskan alasan pengajuan izin atau kondisi sakit secara jelas..."
            {...register("reason")}
            error={errors.reason?.message}
            disabled={isPending}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Unggah Berkas Bukti / Surat Dokter (Opsional)
          </label>
          {isEdit && initialData?.attachment && (
            <div className="mb-3 p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <FileText size={16} className="text-teal-internity shrink-0" />
                <span className="font-medium text-navy-internity truncate max-w-xs">
                  {initialData.attachment.file_name}
                </span>
              </div>
              <a
                href={getStorageUrl(initialData.attachment.file_path)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-teal-internity hover:underline flex items-center gap-1 font-medium"
              >
                Lihat Berkas <ExternalLink size={12} />
              </a>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              icon={<FileText size={16} className="text-slate-500" />}
              {...register("attachment_file")}
              error={errors.attachment_file?.message}
              disabled={isPending}
            />
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <AlertCircle size={13} />
              {isEdit && initialData?.attachment
                ? "Pilih berkas baru jika ingin mengganti bukti lampiran sebelumnya (PDF, PNG, JPG, JPEG maks. 5 MB)."
                : "Format yang didukung: PDF, PNG, JPG, JPEG. Ukuran maks. 5 MB."}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/general/leaves")}
          disabled={isPending}
        >
          Batal
        </Button>
        <Button type="submit" variant="teal-internity" isLoading={isPending} disabled={isPending}>
          {isEdit ? "Simpan Perubahan" : "Kirim Pengajuan Izin"}
        </Button>
      </div>
    </form>
  );
}

