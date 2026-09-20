/* eslint-disable @next/next/no-img-element */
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
import Badge from "@/components/ui/Badge";
import { Attendance } from "@/types";
import { useAuthStore } from "@/stores/useAuthStore";
import SignaturePad from "@/components/ui/SignaturePad";
import { useUploadSignatureMutation } from "@/hooks/mutations/global/settingsMutations";
import { getStorageUrl, formatTime } from "@/lib/utils";
import { AlertTriangle, Camera, ZoomIn, X, User, MapPin, ShieldCheck } from "lucide-react";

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
  const [zoomImage, setZoomImage] = useState<{ src: string; title: string } | null>(null);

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

  const student = selectedAttendance.internship_placement?.student;
  const studentName = student?.full_name ?? "Siswa";
  const studentNis = student?.student_number ?? "-";
  const studentClass = student?.class?.name ?? "-";

  const checkInPhoto = selectedAttendance.check_in_file?.file_path || selectedAttendance.check_in_file_url || selectedAttendance.check_in_file_path;
  const checkOutPhoto = selectedAttendance.check_out_file?.file_path || selectedAttendance.check_out_file_url || selectedAttendance.check_out_file_path;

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
    <>
      <Modal 
        isOpen={isOpen} 
        onClose={handleModalClose} 
        title={isFormDisabled ? "Detail Presensi Siswa" : "Validasi Presensi Siswa"} 
        size="lg"
      >
        <form noValidate onSubmit={handleSubmit(handleFormSubmit)}>
          <div className="space-y-4">
            {/* Header info siswa */}
            <div className="bg-bg border border-border rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <User size={16} className="text-teal" />
                  <span className="text-base font-bold text-navy">{studentName}</span>
                </div>
                <div className="text-xs text-text-muted font-mono flex items-center gap-3">
                  <span>NIS: {studentNis}</span>
                  <span>&bull;</span>
                  <span>Kelas: {studentClass}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <Badge variant="neutral" className="gap-1">
                  <MapPin size={12} className="text-teal" />
                  {selectedAttendance.attendance_location || "Office"}
                </Badge>
                <Badge
                  variant={
                    selectedAttendance.verification_status === "Approved"
                      ? "success"
                      : selectedAttendance.verification_status === "Rejected"
                      ? "danger"
                      : "warning"
                  }
                >
                  {selectedAttendance.verification_status === "Approved"
                    ? "Disetujui"
                    : selectedAttendance.verification_status === "Rejected"
                    ? "Ditolak"
                    : "Pending"}
                </Badge>
              </div>
            </div>

            {/* Mock Location Alert Banner */}
            {selectedAttendance.is_mock_location && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-3 flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-bold block">
                    Peringatan: Presensi ini terdeteksi menggunakan Mock Location (GPS Tiruan / Palsu).
                  </span>
                  {selectedAttendance.notes || selectedAttendance.check_in_notes ? (
                    <p className="text-amber-800">
                      <strong>Catatan Siswa:</strong> &quot;{selectedAttendance.check_in_notes || selectedAttendance.notes}&quot;
                    </p>
                  ) : (
                    <p className="text-amber-800/80 italic">
                      Siswa tidak menyertakan catatan penjelasan lokasi.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Catatan Check-in & Check-out Siswa */}
            {(selectedAttendance.check_in_notes || selectedAttendance.check_out_notes) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {selectedAttendance.check_in_notes && (
                  <div className="bg-teal/5 border border-teal/20 rounded-lg p-2.5 space-y-1">
                    <span className="font-bold text-teal block">Catatan Check-In:</span>
                    <p className="text-navy">{selectedAttendance.check_in_notes}</p>
                  </div>
                )}
                {selectedAttendance.check_out_notes && (
                  <div className="bg-amber/5 border border-amber/20 rounded-lg p-2.5 space-y-1">
                    <span className="font-bold text-amber block">Catatan Check-Out:</span>
                    <p className="text-navy">{selectedAttendance.check_out_notes}</p>
                  </div>
                )}
              </div>
            )}

            {/* Dokumentasi Foto Presensi (Check-In & Check-Out) */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                Dokumentasi Foto Presensi (Selfie Kamera)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Foto Check-In */}
                <div className="border border-border rounded-lg p-3 bg-bg flex flex-col justify-between space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-teal flex items-center gap-1">
                      <Camera size={14} /> Foto Check-In
                    </span>
                    <span className="font-mono text-text-muted">
                      Masuk: {formatTime(selectedAttendance.check_in_at)}
                    </span>
                  </div>
                  <div className="relative aspect-4/3 w-full rounded-md overflow-hidden bg-zinc-900 border border-border flex items-center justify-center group">
                    {checkInPhoto ? (
                      <>
                        <img
                          src={getStorageUrl(checkInPhoto)}
                          alt="Selfie Check-In"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <button
                          type="button"
                          onClick={() => setZoomImage({ src: getStorageUrl(checkInPhoto), title: `Foto Check-In - ${studentName}` })}
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-medium cursor-pointer"
                        >
                          <ZoomIn size={16} /> Perbesar Foto
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-zinc-500 p-4 text-center">
                        <Camera size={28} className="opacity-40 mb-1" />
                        <span className="text-xs">Tidak ada foto selfie</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Foto Check-Out */}
                <div className="border border-border rounded-lg p-3 bg-bg flex flex-col justify-between space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber flex items-center gap-1">
                      <Camera size={14} /> Foto Check-Out
                    </span>
                    <span className="font-mono text-text-muted">
                      Pulang: {formatTime(selectedAttendance.check_out_at)}
                    </span>
                  </div>
                  <div className="relative aspect-4/3 w-full rounded-md overflow-hidden bg-zinc-900 border border-border flex items-center justify-center group">
                    {checkOutPhoto ? (
                      <>
                        <img
                          src={getStorageUrl(checkOutPhoto)}
                          alt="Selfie Check-Out"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <button
                          type="button"
                          onClick={() => setZoomImage({ src: getStorageUrl(checkOutPhoto), title: `Foto Check-Out - ${studentName}` })}
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-medium cursor-pointer"
                        >
                          <ZoomIn size={16} /> Perbesar Foto
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-zinc-500 p-4 text-center">
                        <Camera size={28} className="opacity-40 mb-1" />
                        <span className="text-xs">
                          {selectedAttendance.check_in_at && !selectedAttendance.check_out_at
                            ? "Belum check-out"
                            : "Tidak ada foto selfie"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Form Validasi (bisa diedit jika bukan read-only) */}
            {!isFormDisabled ? (
              <>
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
                          Goreskan tanda tangan Anda di bawah ini sekali. Sistem akan otomatis menyimpannya ke profil dan menyetujui kehadiran siswa.
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-center bg-white border border-border rounded p-1.5 shadow-2xs">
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
              /* Tampilan Read-Only catatan jika ada */
              selectedAttendance.notes && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-text-muted block">Catatan Verifikasi</span>
                  <div className="bg-bg rounded-lg p-3 text-sm text-navy border border-border whitespace-pre-wrap">
                    {selectedAttendance.notes}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-2 mt-6">
            <Button type="button" variant="outline" onClick={handleModalClose} disabled={isSubmitting}>
              {isFormDisabled ? "Tutup" : "Batal"}
            </Button>
            {!isFormDisabled && (
              <Button 
                type="submit" 
                variant="solid" 
                disabled={isSubmitting || (statusVal === "Approved" && !hasSignature && !signatureBlob)} 
                isLoading={isSubmitting} 
                className="cursor-pointer"
              >
                {isAlreadyApproved ? "Perbarui Validasi" : "Simpan Validasi"}
              </Button>
            )}
          </div>
        </form>
      </Modal>

      {/* Lightbox Modal untuk Preview Foto Resolusi Penuh */}
      {zoomImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setZoomImage(null)}
        >
          <div className="relative max-w-4xl w-full flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex items-center justify-between text-white pb-3">
              <span className="font-semibold text-sm">{zoomImage.title}</span>
              <button 
                type="button"
                onClick={() => setZoomImage(null)}
                className="p-1 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="rounded-lg overflow-hidden border border-white/20 shadow-2xl bg-black max-h-[80vh] flex items-center justify-center">
              <img 
                src={zoomImage.src} 
                alt={zoomImage.title} 
                className="max-h-[80vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
