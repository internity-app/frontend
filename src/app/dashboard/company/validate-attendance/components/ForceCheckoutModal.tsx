"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forceCheckoutSchema, ForceCheckoutInput } from "@/schemas";
import { AlertTriangle, X } from "lucide-react";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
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
    <Modal isOpen={isOpen} onClose={onClose} title="Force Check-Out Manual" size="md">
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <div className="bg-danger/10 border border-danger/20 rounded-lg p-3 text-danger text-sm">
              Siswa <strong>{selectedAttendance.internship_placement?.student?.full_name ?? "Siswa"}</strong> terdeteksi belum melakukan absen keluar kemarin.
            </div>

            <div className="space-y-1.5">
              <Input
                label="Jam Pulang Kemarin *"
                type="time"
                id="force_checkout_time"
                {...register("force_checkout_time")}
                error={errors.force_checkout_time?.message}
              />
              <p className="text-sm text-text-muted leading-normal">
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

          <div className="pt-4 border-t border-border flex justify-end gap-2 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              className="bg-danger hover:bg-danger/90 text-white border-danger cursor-pointer"
              disabled={isPending}
              isLoading={isPending}
            >
              Force Check-Out
            </Button>
          </div>
        </form>
    </Modal>
  );
}
