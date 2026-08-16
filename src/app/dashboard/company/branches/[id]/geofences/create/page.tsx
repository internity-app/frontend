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
import { useCreateGeofenceMutation } from "@/hooks/mutations/useGeofenceMutations";
import { useCompanyBranchDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { toast } from "@/lib/toast";

export default function CreateGeofencePage({ params }: { params: Promise<{ id: string }> }) {
  const { hasPermission, hasRoleType, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const branchId = Number(resolvedParams.id);
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;

  const canCreate = hasPermission("company-branches:create");

  const { data: branchDetail, isLoading: isBranchLoading } = useCompanyBranchDetailQuery(branchId, !authLoading);
  
  const createMutation = useCreateGeofenceMutation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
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
    if (branchId) {
      setValue("company_branch_id", branchId);
    }
  }, [branchId, setValue]);

  // Pre-fill coordinate from branch if available and empty
  useEffect(() => {
    if (branchDetail?.latitude && branchDetail?.longitude) {
      setValue("latitude", Number(branchDetail.latitude));
      setValue("longitude", Number(branchDetail.longitude));
    }
  }, [branchDetail, setValue]);

  const onSubmit = async (data: GeofenceInput) => {
    try {
      await createMutation.mutateAsync({
        ...data,
      });
      router.push(isSchoolManagement ? `/dashboard/company/branches/${branchId}/geofences?company_id=${queryCompanyId}` : `/dashboard/company/branches/${branchId}/geofences`);
    } catch (error: unknown) {
      console.error("Gagal menambahkan geofence", error);
      // Let Axios Interceptor and React Query handle the error toast.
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
        setValue("latitude", position.coords.latitude, { shouldValidate: true });
        setValue("longitude", position.coords.longitude, { shouldValidate: true });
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
    <PermissionGate canAccess={canCreate} redirectTo={`/dashboard/company/branches/${branchId}/geofences`}>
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
          title="Tambah Titik Geofence"
          subtitle={`Atur area radius presensi baru untuk cabang ${branchDetail?.name || "..."}.`}
          icon={MapPin}
        />

        <div className="border border-border rounded-lg bg-white shadow-sm w-full">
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
                disabled={isSubmitting || createMutation.isPending || isBranchLoading}
                className="flex items-center gap-2"
              >
                <Save size={16} />
                {isSubmitting || createMutation.isPending ? "Menyimpan..." : "Simpan Geofence"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
