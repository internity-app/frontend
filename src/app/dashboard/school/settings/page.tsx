"use client";

import React, { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolProfileSchema, SchoolProfileInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import dynamic from "next/dynamic";

import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { School, Save, Loader2 } from "lucide-react";
import { useSchoolProfileQuery } from '@/hooks/queries/school/profileQueries';
import { useUpdateSchoolProfileMutation } from '@/hooks/mutations/school/profileMutations';

const MapPicker = dynamic(() => import("@/components/ui/MapPicker"), { ssr: false });

export default function SchoolSettingsPage() {
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("academic-years:read");

  const { data: profile, isLoading: isFetching } = useSchoolProfileQuery();
  const updateMutation = useUpdateSchoolProfileMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<SchoolProfileInput>({
    resolver: zodResolver(schoolProfileSchema),
    defaultValues: {
      npsn: "",
      name: "",
      address: "",
      latitude: null,
      longitude: null,
      geofence_radius: 50,
    },
  });

  const watchedLatitudeRaw = useWatch({ control, name: "latitude" });
  const watchedLongitudeRaw = useWatch({ control, name: "longitude" });
  const watchedLatitude = typeof watchedLatitudeRaw === "number" && !isNaN(watchedLatitudeRaw) ? watchedLatitudeRaw : undefined;
  const watchedLongitude = typeof watchedLongitudeRaw === "number" && !isNaN(watchedLongitudeRaw) ? watchedLongitudeRaw : undefined;
  const watchedRadius = useWatch({ control, name: "geofence_radius" }) ?? 50;

  useEffect(() => {
    if (profile) {
      setValue("npsn", profile.npsn || "");
      setValue("name", profile.name || "");
      setValue("address", profile.address || "");
      setValue("latitude", profile.latitude || null);
      setValue("longitude", profile.longitude || null);
      setValue("geofence_radius", profile.geofence_radius || 50);
    }
  }, [profile, setValue]);

  const onSubmit = async (data: SchoolProfileInput) => {
    try {
      const payload = {
        ...data,
        latitude: typeof data.latitude === "number" && !isNaN(data.latitude) ? data.latitude : null,
        longitude: typeof data.longitude === "number" && !isNaN(data.longitude) ? data.longitude : null,
      };
      await updateMutation.mutateAsync(payload);
    } catch {
      // Interceptor handles error toast
    }
  };

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full pb-10">
        <PageHeader
          title="Pengaturan Sekolah"
          subtitle="Kelola profil sekolah dan konfigurasi geofence absensi untuk penempatan tipe sekolah."
          icon={School}
        />

        {isFetching ? (
          <div className="flex h-64 w-full items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-teal-internity" />
              <p className="text-sm text-slate-500">Memuat data profil sekolah...</p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm w-full">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <Input
                    label="NPSN Sekolah *"
                    id="npsn"
                    {...register("npsn")}
                    error={errors.npsn?.message}
                    placeholder="e.g. 12345678"
                  />
                </div>

                <div>
                  <Input
                    label="Nama Sekolah *"
                    id="name"
                    {...register("name")}
                    error={errors.name?.message}
                    placeholder="e.g. SMK Negeri 1 Bandung"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Textarea
                    label="Alamat Lengkap Sekolah"
                    id="address"
                    {...register("address")}
                    error={errors.address?.message}
                    placeholder="Tuliskan alamat lengkap sekolah..."
                    rows={3}
                  />
                </div>

                <div className="sm:col-span-2 border-t border-slate-200 pt-6">
                  <h3 className="text-sm font-semibold text-teal-internity mb-1">Geofence Lokasi Absensi</h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Konfigurasikan koordinat dan radius geofence aman untuk absensi siswa dengan penempatan di sekolah.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <Input
                      label="Koordinat Latitude GPS"
                      id="latitude"
                      type="number"
                      step="any"
                      {...register("latitude", { valueAsNumber: true })}
                      error={errors.latitude?.message}
                      placeholder="e.g. -6.911854"
                    />

                    <Input
                      label="Koordinat Longitude GPS"
                      id="longitude"
                      type="number"
                      step="any"
                      {...register("longitude", { valueAsNumber: true })}
                      error={errors.longitude?.message}
                      placeholder="e.g. 107.606254"
                    />

                    <Input
                      label="Radius Geofence (Meter)"
                      id="geofence_radius"
                      type="number"
                      {...register("geofence_radius", { valueAsNumber: true })}
                      error={errors.geofence_radius?.message}
                      placeholder="e.g. 50"
                    />
                  </div>

                  <MapPicker
                    latitude={watchedLatitude}
                    longitude={watchedLongitude}
                    radius={watchedRadius}
                    onLocationSelect={(lat, lng) => {
                      setValue("latitude", lat, { shouldValidate: true });
                      setValue("longitude", lng, { shouldValidate: true });
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="flex items-center gap-2"
                >
                  {updateMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}