/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import SmartCamera from "@/components/ui/SmartCamera";
import Button from "@/components/ui/Button";
import { Check, X, ArrowLeft, Loader2 } from "lucide-react";
import { useCheckInMutation, useCheckOutMutation } from "@/hooks/mutations/useAttendanceMutations";
import { useTodayAttendanceQuery } from "@/hooks/queries/useAttendanceQueries";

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

  const handleCapture = (file: File) => {
    setCapturedImage(file);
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

    const formData = new FormData();
    formData.append("latitude", "-6.200000"); // Mock
    formData.append("longitude", "106.816666"); // Mock
    formData.append("is_mock_location", "0");
    formData.append("selfie_image", capturedImage);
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
                <div className="bg-white p-6 grid grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="w-full text-danger border-danger hover:bg-danger/10 py-6"
                    onClick={handleRetake}
                    disabled={isSubmitting}
                  >
                    <X size={24} className="mr-2" /> Ulangi
                  </Button>
                  <Button 
                    variant="solid" 
                    className="w-full py-6"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    isLoading={isSubmitting}
                  >
                    <Check size={24} className="mr-2" /> Kirim
                  </Button>
                </div>
             </div>
          )}
        </div>

      </div>
    </PermissionGate>
  );
}
