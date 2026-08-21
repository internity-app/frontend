"use client";

import React, { useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import SmartCamera from "@/components/ui/SmartCamera";

import { useTodayAttendanceQuery } from "@/hooks/queries/useAttendanceQueries";
import { useCheckInMutation, useCheckOutMutation } from "@/hooks/mutations/useAttendanceMutations";
import Badge from "@/components/ui/Badge";
import { Loader2 } from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { Smartphone } from "lucide-react";
import { useIsMobile } from "@/hooks/useIsMobile";

export default function StudentAttendancePage() {
  const router = useRouter();
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("attendances:read") && hasRoleType("student");
  const canCreate = hasPermission("attendances:create") && hasRoleType("student");
  const isMobile = useIsMobile();

  const { data: todayData, isLoading: isLoadingToday } = useTodayAttendanceQuery();
  const checkInMutation = useCheckInMutation();
  const checkOutMutation = useCheckOutMutation();

  const [locationType, setLocationType] = useState("Office");
  const [notes, setNotes] = useState("");

  const isCheckedIn = !!todayData?.attendance?.check_in_at;
  const isCheckedOut = !!todayData?.attendance?.check_out_at;
  const currentLocationType = isCheckedIn ? todayData?.attendance?.attendance_location || locationType : locationType;

    const handleCapture = (file: File, location: { lat: number; lng: number }) => {
      const formData = new FormData();
      formData.append("latitude", location.lat.toString());
      formData.append("longitude", location.lng.toString());
      formData.append("is_mock_location", "0");
      formData.append("selfie_image", file);
      if (notes.trim()) {
        formData.append("notes", notes);
      }
  
      if (!isCheckedIn) {
        formData.append("attendance_location", locationType);
        checkInMutation.mutate(formData, {
          onSuccess: () => {
            router.push("/dashboard/student/attendance/history");
          }
        });
      } else if (!isCheckedOut) {
        checkOutMutation.mutate(formData, {
          onSuccess: () => {
            router.push("/dashboard/student/attendance/history");
          }
        });
      }
    };

  const isSubmitting = checkInMutation.isPending || checkOutMutation.isPending;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Kehadiran (Absensi)" 
          subtitle="Lakukan absensi harian Anda menggunakan fitur Smart Camera. Wajib berkedip untuk verifikasi Liveness." 
        />

        {isMobile === null ? (
          <div className="flex justify-center p-20"><Loader2 className="animate-spin text-text-muted w-8 h-8" /></div>
        ) : isMobile === false ? (
          <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-border shadow-sm text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
              <Smartphone size={32} />
            </div>
            <h2 className="text-xl font-bold text-navy mb-2">Akses Ditolak (Khusus Mobile)</h2>
            <p className="text-text-muted max-w-md mx-auto">
              Demi keamanan dan akurasi presensi, fitur Smart Camera hanya dapat diakses melalui perangkat <strong>Mobile (HP / Tablet)</strong> yang memiliki sensor GPS dan kamera depan aktif.
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-navy mb-4">Status Hari Ini</h2>
              {isLoadingToday ? (
                <div className="flex justify-center p-4"><Loader2 className="animate-spin text-text-muted" /></div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b border-border pb-2">
                    <span className="text-text-muted">Tipe Penempatan</span>
                    <span className="font-medium text-navy">{todayData?.placement_type || "-"}</span>
                  </div>
                  <div className="flex justify-between border-b border-border pb-2">
                    <span className="text-text-muted">Jam Masuk</span>
                    <span className="font-medium text-navy">{todayData?.work_schedule?.check_in_start || "-"}</span>
                  </div>
                  <div className="flex justify-between border-b border-border pb-2">
                    <span className="text-text-muted">Jam Pulang</span>
                    <span className="font-medium text-navy">{todayData?.work_schedule?.check_out_start || "-"}</span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="text-text-muted">Status Anda</span>
                    {isCheckedOut ? (
                      <Badge variant="success">Selesai</Badge>
                    ) : isCheckedIn ? (
                      <Badge variant="warning">Sedang Bekerja</Badge>
                    ) : (
                      <Badge variant="neutral">Belum Absen</Badge>
                    )}
                  </div>
                </div>
              )}
            </div>

            {!isCheckedOut && !isLoadingToday && (
              <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-navy mb-4">
                  Ambil Foto {isCheckedIn ? "Check-Out" : "Check-In"}
                </h2>

                <div className="space-y-4 mb-5">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-navy">Lokasi Absen</label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className={`flex items-center justify-center gap-2 p-3 border border-border rounded-lg transition-colors has-[:checked]:bg-primary/5 has-[:checked]:border-primary ${isCheckedIn ? "opacity-70 cursor-not-allowed" : "cursor-pointer hover:bg-bg"}`}>
                          <input 
                            type="radio" 
                            value="Office" 
                            checked={currentLocationType === "Office"} 
                            onChange={(e) => !isCheckedIn && setLocationType(e.target.value)} 
                            className="hidden" 
                            disabled={isSubmitting || isCheckedIn} 
                          />
                          <span className="text-sm font-medium">Kantor / Office</span>
                        </label>
                        <label className={`flex items-center justify-center gap-2 p-3 border border-border rounded-lg transition-colors has-[:checked]:bg-primary/5 has-[:checked]:border-primary ${isCheckedIn ? "opacity-70 cursor-not-allowed" : "cursor-pointer hover:bg-bg"}`}>
                          <input 
                            type="radio" 
                            value="Field" 
                            checked={currentLocationType === "Field"} 
                            onChange={(e) => !isCheckedIn && setLocationType(e.target.value)} 
                            className="hidden" 
                            disabled={isSubmitting || isCheckedIn} 
                          />
                          <span className="text-sm font-medium">Lapangan / Field</span>
                        </label>
                        <label className={`flex items-center justify-center gap-2 p-3 border border-border rounded-lg transition-colors has-[:checked]:bg-primary/5 has-[:checked]:border-primary ${isCheckedIn ? "opacity-70 cursor-not-allowed" : "cursor-pointer hover:bg-bg"}`}>
                          <input 
                            type="radio" 
                            value="Remote" 
                            checked={currentLocationType === "Remote"} 
                            onChange={(e) => !isCheckedIn && setLocationType(e.target.value)} 
                            className="hidden" 
                            disabled={isSubmitting || isCheckedIn} 
                          />
                          <span className="text-sm font-medium">Remote / WFH</span>
                        </label>
                      </div>
                    </div>
                  
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-navy">Catatan Tambahan (Opsional)</label>
                    <textarea 
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Contoh: Datang terlambat karena macet, atau Mengerjakan tugas X..."
                      className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary min-h-[80px] resize-y"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <PermissionGate canAccess={canCreate}>
                  <SmartCamera onCapture={handleCapture} isLoading={isSubmitting} buttonText={isCheckedIn ? "Ambil Foto Check-Out" : "Ambil Foto Check-In"} />
                </PermissionGate>
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </PermissionGate>
  );
}

