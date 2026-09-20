/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import SmartCamera from "@/components/ui/SmartCamera";
import Button from "@/components/ui/Button";
import { Check, X, ArrowLeft, Loader2, AlertTriangle } from "lucide-react";
import { useCheckOutMutation } from "@/hooks/mutations/student/attendancesMutations";
import { useCheckInMutation } from "@/hooks/mutations/student/attendancesMutations";
import { useTodayAttendanceQuery } from "@/hooks/queries/student/attendancesQueries";
import { toast } from "@/lib/toast";

export default function CameraAttendancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locationType = searchParams.get("location") || "Office";
  const notes = searchParams.get("notes") || "";

  const { hasPermission, hasRoleType } = useAuthStore();
  const canCreate = hasPermission("attendances:create") && hasRoleType("student");

  const { data: todayData, isLoading: isLoadingToday } = useTodayAttendanceQuery();
  const checkInMutation = useCheckInMutation();
  const checkOutMutation = useCheckOutMutation();

  const [capturedImage, setCapturedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [capturedLocation, setCapturedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isMockLocation, setIsMockLocation] = useState(false);
  const [attendanceNotes, setAttendanceNotes] = useState(notes);

  const isCheckedIn = !!todayData?.attendance?.check_in_at;
  const isCheckedOut = !!todayData?.attendance?.check_out_at;

  const isSubmitting = checkInMutation.isPending || checkOutMutation.isPending;

  useEffect(() => {
    // Return early if not loaded or if somehow already checked out
    if (isLoadingToday) return;
    if (isCheckedOut) {
      router.replace("/dashboard/student/attendance");
    }
  }, [isCheckedOut, isLoadingToday, router]);

  const handleCapture = (file: File, loc?: { lat: number; lng: number }) => {
    setCapturedImage(file);
    if (loc) {
      setCapturedLocation(loc);
      // Check if coordinates indicate emulator or mock
      if (loc.lat === 0 && loc.lng === 0) {
        setIsMockLocation(true);
      }
    }
    setImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleRetake = () => {
    setImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setCapturedImage(null);
  };

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const handleSubmit = () => {
    if (!capturedImage) return;

    if (isMockLocation && !attendanceNotes.trim()) {
      toast.warning("Catatan wajib diisi jika lokasi terdeteksi menggunakan mock location.", "Peringatan Mock Location");
      return;
    }

    const formData = new FormData();
    const lat = capturedLocation ? String(capturedLocation.lat) : "-6.200000";
    const lng = capturedLocation ? String(capturedLocation.lng) : "106.816666";
    formData.append("latitude", lat);
    formData.append("longitude", lng);
    formData.append("is_mock_location", isMockLocation ? "1" : "0");
    formData.append("selfie_image", capturedImage);
    if (attendanceNotes.trim()) {
      formData.append("notes", attendanceNotes.trim());
    }

    if (!isCheckedIn) {
      formData.append("attendance_location", locationType);
      checkInMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/general/attendances");
        }
      });
    } else if (!isCheckedOut) {
      checkOutMutation.mutate(formData, {
        onSuccess: () => {
          router.push("/dashboard/general/attendances");
        }
      });
    }
  };

  if (isLoadingToday) {
    return (
      <div className="flex justify-center p-20"><Loader2 className="animate-spin text-text-muted w-8 h-8" /></div>
    );
  }

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard">
      <div className="flex flex-col h-[calc(100vh-120px)] w-full mx-auto space-y-4">
        
        <div className="flex items-center gap-3 mb-2">
          <Button variant="ghost" size="icon" onClick={() => router.back()} disabled={isSubmitting}>
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-navy">Absensi Wajah</h1>
            <p className="text-sm text-text-muted">
              {isCheckedIn ? "Check-Out" : "Check-In"} • {locationType}
            </p>
          </div>
        </div>

        <div className="flex-1 bg-black rounded-lg overflow-hidden relative shadow-lg flex flex-col">
          {!capturedImage ? (
             <div className="flex-1 w-full h-full relative">
                <SmartCamera 
                  onCapture={handleCapture} 
                  isLoading={isSubmitting} 
                  buttonText={isCheckedIn ? "Ambil Foto Check-Out" : "Ambil Foto Check-In"}
                  autoCapture={true}
                />
             </div>
          ) : (
              <div className="flex-1 flex flex-col">
                <div className="flex-1 relative flex items-center justify-center bg-zinc-900">
                  <img src={imagePreviewUrl!} alt="Preview" className="max-h-full max-w-full object-contain" />
                </div>
                <div className="bg-white p-4 space-y-3">
                  {isMockLocation && (
                    <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-md p-2.5 flex items-start gap-2 text-xs">
                      <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold block">Indikasi Lokasi Tiruan/Mock</span>
                        <span>Catatan wajib diisi di bawah sebagai keterangan:</span>
                      </div>
                    </div>
                  )}
                  {attendanceNotes && !isMockLocation ? (
                    <div className="text-xs text-text-muted bg-bg p-2 rounded border border-border">
                      <span className="font-semibold text-navy">Catatan:</span> {attendanceNotes}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-navy">
                        Catatan Kehadiran {isMockLocation ? "(Wajib)" : "(Opsional)"}
                      </label>
                      <input
                        type="text"
                        value={attendanceNotes}
                        onChange={(e) => setAttendanceNotes(e.target.value)}
                        placeholder="Tuliskan catatan kehadiran atau keterangan..."
                        className="w-full text-xs border border-border rounded px-3 py-2 focus:outline-teal focus:border-teal"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <Button 
                      variant="outline" 
                      className="w-full text-danger border-danger hover:bg-danger/10 py-5"
                      onClick={handleRetake}
                      disabled={isSubmitting}
                    >
                      <X size={20} className="mr-2" /> Ulangi
                    </Button>
                    <Button 
                      variant="solid" 
                      className="w-full py-5"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      isLoading={isSubmitting}
                    >
                      <Check size={20} className="mr-2" /> Kirim
                    </Button>
                  </div>
                </div>
              </div>
          )}
        </div>

      </div>
    </PermissionGate>
  );
}
