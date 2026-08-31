"use client";

import React, { useEffect } from "react";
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
import { useUploadSignatureMutation } from "@/hooks/mutations/useSettingsMutations";
import { Save, AlertTriangle } from "lucide-react";

interface AttendanceVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: VerifyAttendanceFormData) => void;
  selectedAttendance: Attendance | null;
  isPending: boolean;
}

export default function AttendanceVerifyModal({
  isOpen,
  onClose,
  onSubmit,
  selectedAttendance,
  isPending,
}: AttendanceVerifyModalProps) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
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

  if (!isOpen || !selectedAttendance) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Validasi Absensi Siswa" size="md">
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-4">
          <div className="bg-bg border border-border rounded-lg p-3 space-y-1">
            <div className="text-sm font-semibold text-text-muted uppercase tracking-wide">Nama Siswa</div>
            <div className="text-base font-bold text-navy">
              {selectedAttendance.internship_placement?.student?.full_name ?? "Siswa"}
            </div>
            <div className="text-sm font-mono text-text-muted">
              Lokasi Presensi: {selectedAttendance.attendance_location}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="verify_status_select" className="text-sm font-semibold text-navy block">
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
            <p className="text-sm text-text-muted leading-normal">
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

          {statusVal === "Approved" && !user?.signature_file_id && (
            <div className="bg-bg border border-border rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle size={18} className="text-amber shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-navy">
                  Anda belum memiliki tanda tangan master. Silakan buat tanda tangan di bawah ini terlebih dahulu untuk menyetujui kehadiran:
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
