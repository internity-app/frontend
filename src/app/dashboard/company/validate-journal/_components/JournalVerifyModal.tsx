"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { journalValidationSchema, JournalValidationInput } from "@/schemas";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import { DailyReport } from "@/types";

interface JournalVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: JournalValidationInput) => void;
  selectedJournal: DailyReport | null;
  reportStatus: string;
  feedback: string;
  isPending: boolean;
}

export function JournalVerifyModal({
  isOpen,
  onClose,
  onSubmit,
  selectedJournal,
  reportStatus,
  feedback,
  isPending,
}: JournalVerifyModalProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<JournalValidationInput>({
    resolver: zodResolver(journalValidationSchema),
    defaultValues: {
      report_status: (reportStatus as "Approved" | "Revision" | "Rejected") || "Approved",
      feedback: feedback,
    },
  });

  const statusVal = watch("report_status");

  useEffect(() => {
    if (isOpen) {
      setValue("report_status", (reportStatus as "Approved" | "Revision" | "Rejected") || "Approved");
      setValue("feedback", feedback);
    }
  }, [isOpen, reportStatus, feedback, setValue]);

  if (!isOpen || !selectedJournal) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Validasi Jurnal Harian" size="md">
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-4">
          <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1">
            <div className="text-sm font-semibold text-zinc-500 uppercase tracking-wide">Nama Siswa</div>
            <div className="text-base font-bold text-zinc-900 font-sans">
              {selectedJournal.internshipPlacement?.student?.user?.full_name}
            </div>
            <div className="text-sm text-zinc-600 max-h-16 overflow-y-auto italic">
              "{selectedJournal.work_description}"
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="verify_status_select" className="text-sm font-semibold text-zinc-700 block">
              Status Validasi *
            </label>
            <Select
              id="verify_status_select"
              value={statusVal}
              onChange={(e) => setValue("report_status", e.target.value as "Approved" | "Revision" | "Rejected")}
              error={errors.report_status?.message}
              options={[
                { value: "Approved", label: "Setujui Laporan Jurnal" },
                { value: "Revision", label: "Minta Direvisi Siswa" },
                { value: "Rejected", label: "Tolak Laporan Jurnal" },
              ]}
            />
          </div>

          <Textarea
            label="Feedback / Komentar Perbaikan (Opsional)"
            id="verify_notes"
            {...register("feedback")}
            error={errors.feedback?.message}
            placeholder="Masukkan evaluasi atau poin perbaikan untuk siswa..."
            rows={3}
          />
        </div>

        <div className="pt-4 border-t border-zinc-100 flex justify-end gap-2 mt-6">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="solid" disabled={isPending} isLoading={isPending} className="cursor-pointer">
            Simpan Validasi
          </Button>
        </div>
      </form>
    </Modal>
  );
}
