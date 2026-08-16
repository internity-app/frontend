"use client";

import { use, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { MapPin, ArrowLeft, Save } from "lucide-react";
import { geofenceSchema, GeofenceInput } from "@/schemas";
import { useUpdateGeofenceMutation } from "@/hooks/mutations/useGeofenceMutations";
import { useGeofenceDetailQuery } from "@/hooks/queries/useGeofenceQueries";
import { useCompanyBranchDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { toast } from "@/lib/toast";

export default function EditGeofencePage({ params }: { params: Promise<{ id: string; geofence_id: string }> }) {
  const { hasPermission, hasRoleType, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const branchId = Number(resolvedParams.id);
  const geofenceId = Number(resolvedParams.geofence_id);
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;

  const canUpdate = hasPermission("company-branches:update");

  const { data: branchDetail } = useCompanyBranchDetailQuery(branchId, !authLoading);
  const { data: geofenceDetail, isLoading: isGeofenceLoading } = useGeofenceDetailQuery(geofenceId, !authLoading);
  
  const updateMutation = useUpdateGeofenceMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<GeofenceInput>({
    resolver: zodResolver(geofenceSchema),
    defaultValues: {
      company_branch_id: branchId,
      name: "",
      latitude: undefined,
      longitude: undefined,
      radius_meter: 50,
      is_active: true,
    },
  });

  useEffect(() => {
    if (geofenceDetail) {
      reset({
        company_branch_id: geofenceDetail.company_branch_id,
        name: geofenceDetail.name || "",
        latitude: Number(geofenceDetail.latitude),
        longitude: Number(geofenceDetail.longitude),
        radius_meter: geofenceDetail.radius_meter,
        is_active: geofenceDetail.is_active,
      });
    }
  }, [geofenceDetail, reset]);

  const onSubmit = async (data: GeofenceInput) => {
    try {
      await updateMutation.mutateAsync({
        id: geofenceId,
        payload: data,
      });
      router.push(isSchoolManagement ? `/dashboard/company/branches/${branchId}/geofences?company_id=${queryCompanyId}` : `/dashboard/company/branches/${branchId}/geofences`);
    } catch (error: unknown) {
      console.error("Gagal mengedit geofence", error);
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation tidak didukung oleh browser ini.");
      return;
    }
    
    toast.info("Mengambil lokasi saat ini...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue("latitude", position.coords.latitude, { shouldValidate: true, shouldDirty: true });
        setValue("longitude", position.coords.longitude, { shouldValidate: true, shouldDirty: true });
        toast.success("Koordinat berhasil didapatkan.");
      },
      (error) => {
        console.error(error);
        toast.error("Gagal mendapatkan lokasi. Pastikan izin lokasi diberikan.");
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <PermissionGate canAccess={canUpdate} redirectTo={`/dashboard/company/branches/${branchId}/geofences`}>
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches/${branchId}/geofences?company_id=${queryCompanyId}` : `/dashboard/company/branches/${branchId}/geofences`)}
            className="flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            Batal
          </Button>
        </div>

        <PageHeader
          title="Edit Titik Geofence"
          subtitle={`Ubah area radius presensi untuk cabang ${branchDetail?.name || "..."}.`}
          icon={MapPin}
        />

        <div className="border border-border rounded-lg bg-white shadow-sm w-full relative">
          {isGeofenceLoading && (
            <div className="absolute inset-0 z-10 bg-white/70 backdrop-blur-sm flex items-center justify-center rounded-lg">
              <span className="text-text-muted italic text-sm">Memuat data geofence...</span>
            </div>
          )}
          
          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
            
            <div className="space-y-4">
              <Input
                label="Nama Titik (Opsional)"
                placeholder="Contoh: Titik Pabrik Utama, Area Parkir, dll"
                error={errors.name?.message}
                {...register("name")}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Input
                    label="Latitude"
                    type="number"
                    step="0.000000001"
                    placeholder="Contoh: -6.200000"
                    error={errors.latitude?.message}
                    {...register("latitude", { valueAsNumber: true })}
                  />
                </div>
                <div className="space-y-2">
                  <Input
                    label="Longitude"
                    type="number"
                    step="0.000000001"
                    placeholder="Contoh: 106.816666"
                    error={errors.longitude?.message}
                    {...register("longitude", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="flex justify-end mt-1 mb-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={handleGetCurrentLocation}
                  className="flex items-center gap-1.5 text-xs"
                >
                  <MapPin size={13} />
                  Gunakan Lokasi Saat Ini
                </Button>
              </div>

              <Input
                label="Radius Presensi (Meter)"
                type="number"
                placeholder="Contoh: 50"
                error={errors.radius_meter?.message}
                {...register("radius_meter", { valueAsNumber: true })}
              />

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_active"
                  className="w-4 h-4 text-teal border-border rounded focus:ring-teal"
                  {...register("is_active")}
                />
                <label htmlFor="is_active" className="text-sm text-navy cursor-pointer">
                  Geofence Aktif
                </label>
              </div>
            </div>

            <div className="pt-6 border-t border-border flex justify-end">
              <Button
                type="submit"
                variant="solid"
                disabled={!isDirty || isSubmitting || updateMutation.isPending || isGeofenceLoading}
                className="flex items-center gap-2"
              >
                <Save size={16} />
                {isSubmitting || updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
