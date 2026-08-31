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
import { useAuthStore } from "@/stores/useAuthStore";
import SignaturePad from "@/components/ui/SignaturePad";
import { useUploadSignatureMutation } from "@/hooks/mutations/useSettingsMutations";
import { Save, AlertTriangle } from "lucide-react";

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
  const [signatureBlob, setSignatureBlob] = React.useState<Blob | null>(null);

  const handleUploadSignatureInline = async () => {
    if (!signatureBlob) return;
    try {
      const formData = new FormData();
      formData.append("signature_file", signatureBlob, "signature.png");
      await uploadSignatureMutation.mutateAsync(formData);
      await refreshProfile();
      setSignatureBlob(null);
    } catch (err) {
      console.error(err);
    }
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

          {statusVal === "Approved" && !user?.signature_file_id && (
            <div className="bg-bg border border-border rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle size={18} className="text-amber shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-navy">
                  Anda belum memiliki tanda tangan master. Silakan buat tanda tangan di bawah ini terlebih dahulu untuk menyetujui jurnal laporan:
                </p>
              </div>
              <div className="flex justify-center bg-white border border-border rounded p-2">
                <SignaturePad 
                  width={350} 
                  height={150} 
                  onSave={(blob) => setSignatureBlob(blob)} 
                />
              </div>
              {signatureBlob && (
                <div className="flex justify-center">
                  <Button 
                    type="button" 
                    variant="solid" 
                    size="sm"
                    onClick={handleUploadSignatureInline}
                    isLoading={uploadSignatureMutation.isPending}
                    className="flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Save size={14} /> Simpan Tanda Tangan
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-border flex justify-end gap-2 mt-6">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button 
            type="submit" 
            variant="solid" 
            disabled={isPending || (statusVal === "Approved" && !user?.signature_file_id)} 
            isLoading={isPending} 
            className="cursor-pointer"
          >
            Simpan Validasi
          </Button>
        </div>
      </form>
    </Modal>
  );
}
