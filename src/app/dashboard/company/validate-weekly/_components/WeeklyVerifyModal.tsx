"use client";

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { weeklyValidationSchema, WeeklyValidationInput } from "@/schemas";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import SignaturePad from "@/components/ui/SignaturePad";
import { toast } from "@/lib/toast";

import { WeeklyApproval, InternshipPlacement } from "@/types";
import { useSignWeeklyApprovalMutation } from "@/hooks/mutations/useValidateJournalMutations";
interface WeeklyVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedApproval: WeeklyApproval | null;
  getWeekDateRange: (placement: InternshipPlacement | undefined, weekNumber: number) => { text: string; start: string; end: string };
  onSuccess: () => void;
}

export function WeeklyVerifyModal({
  isOpen,
  onClose,
  selectedApproval,
  getWeekDateRange,
  onSuccess,
}: WeeklyVerifyModalProps) {
  const [useMasterSignature, setUseMasterSignature] = useState(true);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<WeeklyValidationInput>({
    resolver: zodResolver(weeklyValidationSchema),
    defaultValues: {
      status: "Approved",
      notes: "",
    },
  });

  const statusVal = watch("status");

  const signMutation = useSignWeeklyApprovalMutation();

  if (!isOpen || !selectedApproval) return null;

  const placement = selectedApproval.internship_placement || selectedApproval.placement;
  const dateRange = getWeekDateRange(placement, selectedApproval.week_number);

  const onSubmit = async (data: WeeklyValidationInput) => {

    try {
      let finalSignatureFile: File | null = null;

      if (!useMasterSignature) {
        if (!signatureFile) {
          toast.error("Silakan klik 'Simpan Tanda Tangan' pada Pad terlebih dahulu untuk merekam paraf.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
        finalSignatureFile = signatureFile;
      }

      if (finalSignatureFile) {
        const formData = new FormData();
        formData.append("signature_file", finalSignatureFile);
        if (data.notes) formData.append("notes", data.notes.trim());
        formData.append("status", data.status);
        await signMutation.mutateAsync({ id: selectedApproval.id, data: formData });
      } else {
        const payload: Record<string, unknown> = { status: data.status };
        if (data.notes) payload.notes = data.notes.trim();
        await signMutation.mutateAsync({ id: selectedApproval.id, data: payload });
      }

      toast.success("Laporan mingguan berhasil ditandatangani dan disetujui.");
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error(err);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Validasi & Tanda Tangan"
      size="md"
      className="p-0"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className="p-6 space-y-4">
            <div className="p-3 border border-border bg-bg/50 rounded-lg space-y-1">
              <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider">Verifikasi Laporan</h4>
              <div className="text-sm font-bold text-navy">
                {placement?.student?.full_name ?? "-"}
              </div>
              <div className="text-xs text-text-muted font-medium">
                Minggu Ke-{selectedApproval.week_number} ({dateRange.text})
              </div>
            </div>

            <Select
              label="Status Persetujuan *"
              id="weekly_status"
              value={statusVal}
              onChange={(e) => setValue("status", e.target.value as "Approved" | "Rejected")}
              error={errors.status?.message}
              options={[
                { value: "Approved", label: "Setujui Laporan Mingguan" },
                { value: "Rejected", label: "Tolak Laporan Mingguan" },
              ]}
            />

            <Textarea
              label="Catatan Pembimbing (Opsional)"
              id="weekly_notes"
              {...register("notes")}
              error={errors.notes?.message}
              placeholder="Tuliskan catatan evaluasi mingguan..."
              rows={2}
            />

            <div className="space-y-3 pt-1">
              <label className="block text-sm font-semibold text-navy">Metode Tanda Tangan</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setUseMasterSignature(true)}
                  className={`flex-1 py-2 px-3 border text-xs font-bold rounded-md transition ${
                    useMasterSignature
                      ? "bg-bg text-white-muted border-border shadow-sm"
                      : "bg-white text-text-muted border-border hover:bg-bg"
                  }`}
                >
                  Gunakan Master Signature
                </button>
                <button
                  type="button"
                  onClick={() => setUseMasterSignature(false)}
                  className={`flex-1 py-2 px-3 border text-xs font-bold rounded-md transition ${
                    !useMasterSignature
                      ? "bg-bg text-white-muted border-border shadow-sm"
                      : "bg-white text-text-muted border-border hover:bg-bg"
                  }`}
                >
                  Tulis Tangan Baru
                </button>
              </div>
            </div>

            {useMasterSignature ? (
              <div className="flex items-start gap-2 bg-blue-50 text-blue-800 text-xs p-3 rounded-md">
                <ShieldCheck size={16} className="shrink-0 mt-0.5 text-blue-600" />
                <p>
                  Sistem akan secara otomatis menempelkan tanda tangan digital yang tersimpan pada profil akun Anda
                  sebagai paraf persetujuan.
                </p>
              </div>
            ) : (
              <div className="space-y-2 border border-border rounded-lg p-2.5 bg-bg shadow-inner">
                <span className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                  Goreskan Paraf Anda
                </span>
                <div className="border border-border rounded overflow-hidden bg-white">
                  <SignaturePad
                    onSave={(blob) => {
                      if (!blob) {
                        setSignatureFile(null);
                        return;
                      }
                      const file = new File([blob], "signature.png", { type: "image/png" });
                      setSignatureFile(file);
                      toast.success("Paraf berhasil direkam. Silakan klik 'Setujui & Paraf' di bawah.");
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end px-5 py-4 border-t border-border bg-bg gap-2">
            <Button variant="outline" size="sm" type="button" onClick={onClose} disabled={signMutation.isPending}>
              Batal
            </Button>
            <Button
              variant="solid"
              size="sm"
              type="submit"
              disabled={signMutation.isPending}
              isLoading={signMutation.isPending}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 size={14} />
              <span>Setujui & Paraf</span>
            </Button>
          </div>
        </form>
    </Modal>
  );
}
