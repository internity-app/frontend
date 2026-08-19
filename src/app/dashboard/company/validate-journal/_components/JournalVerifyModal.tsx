"use client";

import React, { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { journalValidationSchema, JournalValidationFormData } from "@/schemas";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import { DailyReport } from "@/types";

interface JournalVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: JournalValidationFormData) => void;
  selectedJournal: DailyReport | null;
  isPending: boolean;
}

export function JournalVerifyModal({
  isOpen,
  onClose,
  onSubmit,
  selectedJournal,
  isPending,
}: JournalVerifyModalProps) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<JournalValidationFormData>({
    resolver: zodResolver(journalValidationSchema),
    defaultValues: {
      report_status: "Approved",
      feedback: "",
    },
  });

  const statusVal = useWatch({ control, name: "report_status" });

  useEffect(() => {
    if (isOpen && selectedJournal) {
      let initialStatus = selectedJournal.report_status as "Approved" | "Revision" | "Rejected" | "Pending";
      if (initialStatus === "Pending" || !initialStatus) {
        initialStatus = "Approved";
      }
      reset({
        report_status: initialStatus as "Approved" | "Revision" | "Rejected",
        feedback: selectedJournal.feedback || "",
      });
    } else if (!isOpen) {
      reset();
    }
  }, [isOpen, selectedJournal, reset]);

  if (!isOpen || !selectedJournal) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Validasi Jurnal Harian" size="md">
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-4">
          <div className="bg-bg border border-border rounded-lg p-3 space-y-1">
            <div className="text-sm font-semibold text-text-muted uppercase tracking-wide">Nama Siswa</div>
            <div className="text-base font-bold text-navy font-sans">
              {selectedJournal.student_name ?? "Siswa"}
            </div>
            <div className="text-sm text-text-muted max-h-16 overflow-y-auto italic">
              &quot;{selectedJournal.work_description}&quot;
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="verify_status_select" className="text-sm font-semibold text-navy block">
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

        <div className="pt-4 border-t border-border flex justify-end gap-2 mt-6">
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
