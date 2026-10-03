"use client";

import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { verifyAttendanceSchema, VerifyAttendanceFormData } from "@/schemas";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import { Attendance } from "@/types";
import { useAuthStore } from "@/stores/useAuthStore";
import SignaturePad from "@/components/ui/SignaturePad";
import { useUploadSignatureMutation } from "@/hooks/mutations/global/settingsMutations";
import { AlertTriangle, ShieldCheck, Save } from "lucide-react";

interface AttendanceVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: VerifyAttendanceFormData) => void;
  selectedAttendance: Attendance | null;
  isPending: boolean;
  readOnly?: boolean;
}

export default function AttendanceVerifyModal({
  isOpen,
  onClose,
  onSubmit,
  selectedAttendance,
  isPending,
  readOnly = false,
}: AttendanceVerifyModalProps) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<VerifyAttendanceFormData>({
    resolver: zodResolver(verifyAttendanceSchema),
    defaultValues: {
      verification_status: "Approved",
      is_overtime: false,
      notes: "",
    },
  });

  const { user, refreshProfile } = useAuthStore();
  const uploadSignatureMutation = useUploadSignatureMutation();
  const [signatureBlob, setSignatureBlob] = useState<Blob | null>(null);

  const statusVal = useWatch({ control, name: "verification_status" });
  const overtimeVal = useWatch({ control, name: "is_overtime" });

  useEffect(() => {
    if (isOpen && selectedAttendance) {
      let initialStatus = selectedAttendance.verification_status as "Approved" | "Rejected" | "Pending";
      if (initialStatus === "Pending" || !initialStatus) {
        initialStatus = "Approved";
      }
      setValue("verification_status", initialStatus as "Approved" | "Rejected");
      setValue("is_overtime", !!selectedAttendance.is_overtime);
      setValue("notes", selectedAttendance.notes || "");
    }
  }, [isOpen, selectedAttendance, setValue]);

  const handleModalClose = () => {
    setSignatureBlob(null);
    reset();
    onClose();
  };

  if (!isOpen || !selectedAttendance) return null;

  const hasSignature = Boolean(
    user?.signature?.id ||
    user?.signature?.file_path ||
    user?.signature_file_id ||
    (user as { signature_id?: number })?.signature_id
  );

  const isAlreadyApproved = selectedAttendance.verification_status === "Approved";
  const isFormDisabled = readOnly;
  const isSubmitting = isPending || uploadSignatureMutation.isPending;

  const handleFormSubmit = async (data: VerifyAttendanceFormData) => {
    if (data.verification_status === "Approved" && !hasSignature) {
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
    <Modal 
      isOpen={isOpen} 
      onClose={handleModalClose} 
      title={isFormDisabled ? "Detail Presensi Siswa" : "Validasi Presensi Siswa"} 
      size="md"
    >
      <form noValidate onSubmit={handleSubmit(handleFormSubmit)}>
        <div className="space-y-4">
          {!isFormDisabled ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="verify_status_select" className="text-sm font-semibold text-navy-internity block">
                  Status Absensi *
                </label>
                <Select
                  id="verify_status_select"
                  value={statusVal}
                  onChange={(e) => setValue("verification_status", e.target.value as "Approved" | "Rejected")}
                  error={errors.verification_status?.message}
                  options={[
                    { value: "Approved", label: "Setujui Kehadiran" },
                    { value: "Rejected", label: "Tolak Kehadiran" },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 pt-2">
                  <Checkbox
                    id="is_overtime_checkbox"
                    label="Setujui Lembur (Overtime)"
                    checked={!!overtimeVal}
                    onChange={(e) => setValue("is_overtime", e.target.checked)}
                  />
                </div>
                <p className="text-sm text-slate-500 leading-normal">
                  * Beri tanda centang jika siswa berhak mendapatkan jam lembur untuk kehadiran hari ini.
                </p>
              </div>

              <Textarea
                label="Catatan Pembimbing (Opsional)"
                id="notes"
                {...register("notes")}
                error={errors.notes?.message}
                placeholder="Tuliskan catatan verifikasi..."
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
                <div className="bg-amber-500-50/60 border border-amber-500-200 rounded-lg p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <AlertTriangle size={18} className="text-amber-500-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-500-900">
                      <span className="font-semibold block text-amber-500-950">Master Tanda Tangan Belum Dibuat</span>
                      <span className="text-amber-500-800 leading-relaxed">
                        Goreskan tanda tangan Anda di bawah ini sekali. Sistem akan otomatis menyimpannya ke profil dan menyetujui kehadiran siswa.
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
            </>
          ) : (
            selectedAttendance.notes && (
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-500 block">Catatan Verifikasi</span>
                <div className="bg-slate-50 rounded-lg p-3 text-sm text-navy-internity border border-slate-200 whitespace-pre-wrap">
                  {selectedAttendance.notes}
                </div>
              </div>
            )
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end gap-2 mt-6">
          <Button type="button" variant="outline" onClick={handleModalClose} disabled={isSubmitting}>
            {isFormDisabled ? "Tutup" : "Batal"}
          </Button>
          {!isFormDisabled && (
            <Button 
              type="submit" 
              variant="teal-internity"
              disabled={isSubmitting || (statusVal === "Approved" && !hasSignature && !signatureBlob)} 
              isLoading={isSubmitting} 
              className="cursor-pointer"
            >
                  <Save size={14} /> {isAlreadyApproved ? "Perbarui Validasi" : "Simpan Validasi"}
                </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
