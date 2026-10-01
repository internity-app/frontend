"use client";

import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { journalValidationSchema, JournalValidationFormData } from "@/schemas/student/journalSchema";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import { DailyReport } from "@/types";
import { useAuthStore } from "@/stores/useAuthStore";
import SignaturePad from "@/components/ui/SignaturePad";
import { useUploadSignatureMutation } from "@/hooks/mutations/global/settingsMutations";
import { AlertTriangle, ShieldCheck, Save } from "lucide-react";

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

  const { user, refreshProfile } = useAuthStore();
  const uploadSignatureMutation = useUploadSignatureMutation();
  const [signatureBlob, setSignatureBlob] = useState<Blob | null>(null);

  const handleClose = () => {
    setSignatureBlob(null);
    reset();
    onClose();
  };

  const statusVal = useWatch({ control, name: "report_status" });

  useEffect(() => {
    if (isOpen && selectedJournal) {
      let initialStatus = selectedJournal.report_status;
      if (initialStatus === "Pending" || initialStatus === "Submitted" || !initialStatus) {
        initialStatus = "Approved";
      }
      reset({
        report_status: initialStatus as "Approved" | "Revision" | "Rejected",
        feedback: selectedJournal.feedback || "",
      });
    }
  }, [isOpen, selectedJournal, reset]);

  if (!isOpen || !selectedJournal) return null;

  const hasSignature = Boolean(
    user?.signature?.id ||
    user?.signature?.file_path ||
    user?.signature_file_id ||
    (user as { signature_id?: number })?.signature_id
  );

  const isSubmitting = isPending || uploadSignatureMutation.isPending;

  const handleFormSubmit = async (data: JournalValidationFormData) => {
    if (data.report_status === "Approved" && !hasSignature) {
      if (!signatureBlob) return;
      try {
        const formData = new FormData();
        formData.append("signature_file", signatureBlob, "signature.png");
        await uploadSignatureMutation.mutateAsync(formData);
        await refreshProfile();
      } catch (err) {
        console.error("Gagal mengunggah master tanda tangan:", err);
        return;
      }
    }
    onSubmit(data);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Validasi Jurnal Harian" size="md">
      <form noValidate onSubmit={handleSubmit(handleFormSubmit)}>
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Nama Siswa</div>
            <div className="text-base font-bold text-navy-internity font-sans">
              {selectedJournal.student_name ?? "Siswa"}
            </div>
            <div className="text-xs text-slate-500 max-h-16 overflow-y-auto italic">
              &quot;{selectedJournal.work_description}&quot;
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="verify_status_select" className="text-sm font-semibold text-navy-internity block">
              Status Validasi <span className="text-red-600">*</span>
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
            label="Feedback / Catatan Evaluasi (Opsional)"
            id="verify_notes"
            {...register("feedback")}
            error={errors.feedback?.message}
            placeholder="Masukkan evaluasi, saran, atau poin perbaikan untuk siswa..."
            rows={3}
          />

          {statusVal === "Approved" && hasSignature && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-600 shrink-0" />
                <div>
                  <span className="font-semibold block text-emerald-950">Tanda Tangan Digital Terpasang</span>
                  <span className="text-emerald-700 text-[11px]">
                    Paraf digital resmi ({user?.full_name || user?.username || "Pembimbing"}) akan disematkan secara otomatis.
                  </span>
                </div>
              </div>
            </div>
          )}

          {statusVal === "Approved" && !hasSignature && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <span className="font-semibold block text-amber-950">Master Tanda Tangan Belum Dibuat</span>
                  <span className="text-amber-800 leading-relaxed">
                    Goreskan tanda tangan Anda di bawah ini sekali. Sistem akan otomatis menyimpannya ke profil dan menyetujui laporan jurnal ini.
                  </span>
                </div>
              </div>
              <div className="flex justify-center bg-white border border-slate-200 rounded p-1.5 shadow-2xs">
                <SignaturePad
                  width={350}
                  height={140}
                  onSave={(blob) => setSignatureBlob(blob)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end gap-2 mt-6">
          <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            variant="teal-internity"
            disabled={isSubmitting || (statusVal === "Approved" && !hasSignature && !signatureBlob)}
            isLoading={isSubmitting}
            className="cursor-pointer"
          >
                  <Save size={14} /> Simpan Validasi
                </Button>
        </div>
      </form>
    </Modal>
  );
}
