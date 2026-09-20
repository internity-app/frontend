"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { weeklyValidationSchema, WeeklyValidationFormData } from "@/schemas";
import { CheckCircle2, ShieldCheck, PenTool, AlertTriangle } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Checkbox from "@/components/ui/Checkbox";
import SignaturePad from "@/components/ui/SignaturePad";
import { WeeklyApproval } from "@/types";
import { useSignWeeklyApprovalMutation } from "@/hooks/mutations/student/weeklyApprovalsMutations";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUploadSignatureMutation } from "@/hooks/mutations/global/settingsMutations";

interface WeeklySignModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedApproval: WeeklyApproval | null;
  onSuccess?: () => void;
}

export function WeeklySignModal({
  isOpen,
  onClose,
  selectedApproval,
  onSuccess,
}: WeeklySignModalProps) {
  const { user, refreshProfile } = useAuthStore();
  const uploadSignatureMutation = useUploadSignatureMutation();

  const hasMasterSignature = Boolean(
    user?.signature?.id ||
    user?.signature?.file_path ||
    user?.signature_file_id ||
    (user as { signature_id?: number })?.signature_id
  );

  const [useMasterSignature, setUseMasterSignature] = useState(true);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [saveAsMaster, setSaveAsMaster] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<WeeklyValidationFormData>({
    resolver: zodResolver(weeklyValidationSchema),
    defaultValues: {
      status: "Approved",
      notes: "",
    },
  });

  const statusVal = useWatch({ control, name: "status" });
  const signMutation = useSignWeeklyApprovalMutation();

  if (!isOpen || !selectedApproval) return null;

  const placement = selectedApproval.internship_placement;
  const startDate = placement?.start_date;
  let dateRangeText = "-";
  if (startDate) {
    const start = new Date(startDate);
    const weekStart = new Date(start.getTime() + (selectedApproval.week_number - 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
    const formatIndo = (d: Date) =>
      d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    dateRangeText = `${formatIndo(weekStart)} s/d ${formatIndo(weekEnd)}`;
  }

  const handleModalClose = () => {
    reset();
    setSignatureFile(null);
    setSaveAsMaster(false);
    setUseMasterSignature(true);
    onClose();
  };

  const isSubmitting = signMutation.isPending || uploadSignatureMutation.isPending;

  const onSubmit = async (data: WeeklyValidationFormData) => {
    try {
      let finalSignatureFile: File | null = null;

      if (!useMasterSignature) {
        if (!signatureFile) {
          return;
        }
        finalSignatureFile = signatureFile;

        // Jika dicentang simpan sebagai master TTD profil
        if (saveAsMaster) {
          const profileFormData = new FormData();
          profileFormData.append("signature_file", signatureFile, "signature.png");
          await uploadSignatureMutation.mutateAsync(profileFormData);
          await refreshProfile();
        }
      }

      if (finalSignatureFile) {
        const formData = new FormData();
        formData.append("signature_file", finalSignatureFile);
        if (data.notes) formData.append("notes", data.notes.trim());
        formData.append("status", data.status);
        await signMutation.mutateAsync({ id: selectedApproval.id, data: formData });
      } else {
        const payload: Partial<WeeklyValidationFormData> = { status: data.status };
        if (data.notes) payload.notes = data.notes.trim();
        await signMutation.mutateAsync({ id: selectedApproval.id, data: payload });
      }

      onSuccess?.();
      handleModalClose();
    } catch {
      // Handled by global axios error toast
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title="Validasi & Paraf Digital Laporan Mingguan"
      size="md"
      className="p-0"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className="p-6 space-y-4">
          <div className="p-3.5 border border-slate-200 bg-slate-50/50 rounded-lg space-y-1">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Verifikasi Laporan Siswa
            </h4>
            <div className="text-sm font-bold text-navy-internity">
              {placement?.student?.full_name ?? "-"}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Minggu Ke-{selectedApproval.week_number} ({dateRangeText})
            </div>
            <div className="text-xs text-slate-500 font-mono">
              {placement?.company?.name ?? "-"} {placement?.company_branch ? `(${placement.company_branch.name})` : ""}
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

          {statusVal === "Approved" && (
            <>
              <div className="space-y-3 pt-1">
                <label className="block text-sm font-semibold text-navy-internity">Metode Tanda Tangan / Paraf</label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => setUseMasterSignature(true)}
                    className={`flex-1 py-2 px-3 border text-xs font-bold rounded-md transition ${
                      useMasterSignature
                        ? "bg-teal-internity text-white border-teal-internity shadow-sm"
                        : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Gunakan Master Signature
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setUseMasterSignature(false)}
                    className={`flex-1 py-2 px-3 border text-xs font-bold rounded-md transition ${
                      !useMasterSignature
                        ? "bg-teal-internity text-white border-teal-internity shadow-sm"
                        : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Tulis Tangan Baru
                  </Button>
                </div>
              </div>

              {useMasterSignature ? (
                hasMasterSignature ? (
                  <div className="flex items-start gap-2.5 bg-emerald-50 text-emerald-900 text-xs p-3 rounded-md border border-emerald-200">
                    <ShieldCheck size={18} className="shrink-0 mt-0.5 text-emerald-600" />
                    <div>
                      <span className="font-semibold block text-emerald-950">Master Tanda Tangan Terpasang</span>
                      <p className="leading-relaxed text-emerald-800 text-[11px]">
                        Sistem akan otomatis menempelkan tanda tangan resmi ({user?.full_name || user?.username || "Pembimbing"}) sebagai paraf pengesahan.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 bg-amber-50 text-amber-900 text-xs p-3 rounded-md border border-amber-200">
                    <AlertTriangle size={18} className="shrink-0 mt-0.5 text-amber-600" />
                    <div>
                      <span className="font-semibold block text-amber-950">Master Tanda Tangan Belum Dibuat</span>
                      <p className="leading-relaxed text-amber-800 text-[11px]">
                        Anda belum memiliki master tanda tangan pada profil. Silakan pilih tab <strong>Tulis Tangan Baru</strong> di atas untuk membuat paraf.
                      </p>
                    </div>
                  </div>
                )
              ) : (
                <div className="space-y-3 border border-slate-200 rounded-lg p-3 bg-slate-50 shadow-inner">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Goreskan Paraf Anda
                    </span>
                    {signatureFile && (
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 size={12} /> Paraf tersimpan
                      </span>
                    )}
                  </div>
                  <div className="border border-slate-200 rounded overflow-hidden bg-white">
                    <SignaturePad
                      onSave={(blob) => {
                        if (!blob) {
                          setSignatureFile(null);
                          return;
                        }
                        const file = new File([blob], "signature.png", { type: "image/png" });
                        setSignatureFile(file);
                      }}
                    />
                  </div>
                  {!signatureFile && (
                    <p className="text-[11px] text-red-600 font-medium">
                      * Harap goreskan tanda tangan pada area di atas sebelum melanjutkan.
                    </p>
                  )}
                  <div className="pt-1">
                    <Checkbox
                      id="save_as_master_checkbox"
                      label="Simpan juga sebagai Master Tanda Tangan profil saya"
                      checked={saveAsMaster}
                      onChange={(e) => setSaveAsMaster(e.target.checked)}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-end px-5 py-4 border-t border-slate-200 bg-slate-50 gap-2">
          <Button variant="outline" size="sm" type="button" onClick={handleModalClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            variant="teal-internity"
            size="sm"
            type="submit"
            disabled={
              isSubmitting ||
              (statusVal === "Approved" && useMasterSignature && !hasMasterSignature) ||
              (statusVal === "Approved" && !useMasterSignature && !signatureFile)
            }
            isLoading={isSubmitting}
            className="flex items-center gap-1.5 cursor-pointer"
          >
            {statusVal === "Approved" ? (
              <>
                <PenTool size={14} />
                <span>Sahkan & Beri Paraf</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                <span>Simpan Keputusan</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
