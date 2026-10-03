"use client";

import React, { useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";


import { useTodayAttendanceQuery } from "@/hooks/queries/student/attendancesQueries";
import { useCheckOutMutation } from "@/hooks/mutations/student/attendancesMutations";
import { useCheckInMutation } from "@/hooks/mutations/student/attendancesMutations";
import Badge from "@/components/ui/Badge";
import { Loader2, Smartphone, Camera } from "lucide-react";
import { useIsMobile } from "@/hooks/useIsMobile";

import PageHeader from "@/components/ui/PageHeader";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";

import Button from "@/components/ui/Button";

export default function StudentAttendancePage() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("attendances:read") && hasRoleType("student");
  const canCreate = hasPermission("attendances:create") && hasRoleType("student");

  const { data: todayData, isLoading: isLoadingToday } = useTodayAttendanceQuery();
  const checkInMutation = useCheckInMutation();
  const checkOutMutation = useCheckOutMutation();

  const [locationType, setLocationType] = useState("Office");

  const isCheckedIn = !!todayData?.attendance?.check_in_at;
  const isCheckedOut = !!todayData?.attendance?.check_out_at;

  const currentLocationType = isCheckedIn ? todayData?.attendance?.attendance_location || locationType : locationType;

  const isSubmitting = checkInMutation.isPending || checkOutMutation.isPending;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Kehadiran (Absensi)" 
          subtitle="Lakukan absensi harian Anda menggunakan fitur Smart Camera. Wajib berkedip untuk verifikasi Liveness." 
          icon={Camera}
        />

        {isMobile === null ? (
          <div className="flex justify-center p-20"><Loader2 className="animate-spin text-slate-500 w-8 h-8" /></div>
        ) : isMobile === false ? (
          <div className="flex flex-col items-center justify-center p-12 bg-white rounded-lg border border-slate-200 shadow-sm text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
              <Smartphone size={32} />
            </div>
            <h2 className="text-xl font-bold text-navy-internity mb-2">Akses Ditolak (Khusus Mobile)</h2>
            <p className="text-slate-500 max-w-md mx-auto">
              Demi keamanan dan akurasi presensi, fitur Smart Camera hanya dapat diakses melalui perangkat <strong>Mobile (HP / Tablet)</strong> yang memiliki sensor GPS dan kamera depan aktif.
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-navy-internity mb-4">Status Hari Ini</h2>
              {isLoadingToday ? (
                <div className="flex justify-center p-4"><Loader2 className="animate-spin text-slate-500" /></div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Tipe Penempatan</span>
                    <span className="font-medium text-navy-internity">{todayData?.placement_type || "-"}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Jam Masuk</span>
                    <span className="font-medium text-navy-internity">{todayData?.work_schedule?.work_start_time || "-"}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Jam Pulang</span>
                    <span className="font-medium text-navy-internity">{todayData?.work_schedule?.work_end_time || "-"}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Toleransi Terlambat</span>
                    <span className="font-medium text-amber-500 font-mono">{todayData?.work_schedule?.late_after || "-"}</span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="text-slate-500">Status Anda</span>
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
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-navy-internity mb-4">
                  Ambil Foto {isCheckedIn ? "Check-Out" : "Check-In"}
                </h2>

                <div className="space-y-4 mb-5">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-navy-internity">Lokasi Absen</label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className={`flex items-center justify-center gap-2 p-3 border border-slate-200 rounded-lg transition-colors has-checked:bg-teal-internity/5 has-checked:border-teal-internity ${isCheckedIn ? "opacity-70 cursor-not-allowed" : "cursor-pointer hover:bg-slate-50"}`}>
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
                        <label className={`flex items-center justify-center gap-2 p-3 border border-slate-200 rounded-lg transition-colors has-checked:bg-teal-internity/5 has-checked:border-teal-internity ${isCheckedIn ? "opacity-70 cursor-not-allowed" : "cursor-pointer hover:bg-slate-50"}`}>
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
                        <label className={`flex items-center justify-center gap-2 p-3 border border-slate-200 rounded-lg transition-colors has-checked:bg-teal-internity/5 has-checked:border-teal-internity ${isCheckedIn ? "opacity-70 cursor-not-allowed" : "cursor-pointer hover:bg-slate-50"}`}>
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
                  </div>

                  <PermissionGate canAccess={canCreate}>
                    <Button 
                      size="lg"
                      className="w-full font-medium"
                      onClick={() => {
                        router.push(`/dashboard/student/attendances/camera?location=${currentLocationType}`);
                      }}
                      disabled={isSubmitting || isCheckedIn}
                    >
                    Absen Sekarang
                  </Button>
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

