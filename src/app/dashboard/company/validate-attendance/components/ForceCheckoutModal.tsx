"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forceCheckoutSchema, ForceCheckoutInput } from "@/schemas";
import { AlertTriangle, X } from "lucide-react";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Input from "@/components/ui/Input";
import { Attendance } from "@/types";

interface ForceCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ForceCheckoutInput) => void;
  selectedAttendance: Attendance | null;
  forceCheckoutTime: string;
  notes: string;
  isPending: boolean;
}

export default function ForceCheckoutModal({
  isOpen,
  onClose,
  onSubmit,
  selectedAttendance,
  forceCheckoutTime,
  notes,
  isPending,
}: ForceCheckoutModalProps) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ForceCheckoutInput>({
    resolver: zodResolver(forceCheckoutSchema),
    defaultValues: {
      force_checkout_time: forceCheckoutTime,
      notes: notes,
    },
  });

  useEffect(() => {
    if (isOpen) {
      setValue("force_checkout_time", forceCheckoutTime);
      setValue("notes", notes);
    }
  }, [isOpen, forceCheckoutTime, notes, setValue]);

  if (!isOpen || !selectedAttendance) return null;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150 cursor-pointer"
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 cursor-default">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
          <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2 text-red-600">
            <AlertTriangle size={18} className="shrink-0" />
            Force Check-Out Manual
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="p-6 space-y-4">
            <div className="bg-red-50/50 border border-red-200 rounded-lg p-3 text-red-800 text-sm">
              Siswa <strong>{selectedAttendance.student?.user?.full_name || selectedAttendance.student?.full_name || selectedAttendance.internship_placement?.student?.user?.full_name || "Siswa"}</strong> terdeteksi belum melakukan absen keluar kemarin.
            </div>

            <div className="space-y-1.5">
              <Input
                label="Jam Pulang Kemarin *"
                type="time"
                id="force_checkout_time"
                {...register("force_checkout_time")}
                error={errors.force_checkout_time?.message}
              />
              <p className="text-sm text-zinc-400 leading-normal">
                * Masukkan jam pulang riil siswa kemarin secara manual.
              </p>
            </div>

            <Textarea
              label="Alasan / Catatan *"
              id="force_notes"
              {...register("notes")}
              error={errors.notes?.message}
              placeholder="Alasan pengisian paksa (misal: Siswa HP mati/lupa)..."
              rows={3}
            />
          </div>

          <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              className="bg-red-600 hover:bg-red-700 text-white border-red-600 cursor-pointer"
              disabled={isPending}
              isLoading={isPending}
            >
              Force Check-Out
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
