"use client";

import { use, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Checkbox from "@/components/ui/Checkbox";
import { MapPin, Save } from "lucide-react";
import { geofenceSchema, GeofenceInput } from "@/schemas";
import { useCreateCompanyGeofenceMutation } from "@/hooks/mutations/company/geofencesMutations";
import { useCompanyBranchDetailQuery } from "@/hooks/queries/company/branchesQueries";
import dynamic from "next/dynamic";

const MapPicker = dynamic(() => import("@/components/ui/MapPicker"), { ssr: false });

export default function CreateGeofencePage({ params }: { params: Promise<{ id: string }> }) {
  const { hasPermission, hasRoleType, isLoading: authLoading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const branchId = Number(resolvedParams.id);
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;

  const canCreate = hasPermission("geofences:create");
  const { data: branchDetail, isLoading: isBranchLoading } = useCompanyBranchDetailQuery(branchId, !authLoading);
  
  const createMutation = useCreateCompanyGeofenceMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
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

  const watchedLatitude = useWatch({ control, name: "latitude" });
  const watchedLongitude = useWatch({ control, name: "longitude" });
  const watchedRadius = useWatch({ control, name: "radius_meter" });

  const onSubmit = async (data: GeofenceInput) => {
    try {
      await createMutation.mutateAsync({
        ...data,
      });
      router.push(isSchoolManagement ? `/dashboard/company/branches/${branchId}/geofences?company_id=${queryCompanyId}` : `/dashboard/company/branches/${branchId}/geofences`);
    } catch {
      // Let Axios Interceptor and React Query handle the error toast.
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo={`/dashboard/company/branches/${branchId}/geofences`}>
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Titik Geofence"
          subtitle={`Atur area radius presensi baru untuk cabang ${branchDetail?.name || "..."}.`}
          backUrl={isSchoolManagement ? `/dashboard/company/branches/${branchId}/geofences?company_id=${queryCompanyId}` : `/dashboard/company/branches/${branchId}/geofences`}
          icon={MapPin}
        />

        <div className="border border-slate-200 rounded-lg bg-white shadow-sm w-full">
          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
            
            <div className="space-y-4">
              <Input
                label="Nama Titik (Opsional)"
                placeholder="Contoh: Titik Pabrik Utama, Area Parkir, dll"
                error={errors.name?.message}
                {...register("name")}
              />

              <MapPicker
                latitude={watchedLatitude}
                longitude={watchedLongitude}
                radius={watchedRadius}
                onLocationSelect={(lat, lng) => {
                  setValue("latitude", lat, { shouldValidate: true });
                  setValue("longitude", lng, { shouldValidate: true });
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Input
                    label="Latitude"
                    type="number"
                    step="any"
                    placeholder="Contoh: -6.200000"
                    error={errors.latitude?.message}
                    {...register("latitude", { valueAsNumber: true })}
                  />
                </div>
                <div className="space-y-2">
                  <Input
                    label="Longitude"
                    type="number"
                    step="any"
                    placeholder="Contoh: 106.816666"
                    error={errors.longitude?.message}
                    {...register("longitude", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <Input
                label="Radius Presensi (Meter)"
                type="number"
                placeholder="Contoh: 50"
                error={errors.radius_meter?.message}
                {...register("radius_meter", { valueAsNumber: true })}
              />

              <div className="flex items-center gap-2 pt-2">
                <Checkbox
                  id="is_active"
                  {...register("is_active")}
                />
                <label htmlFor="is_active" className="text-sm text-navy cursor-pointer">
                  Geofence Aktif
                </label>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 flex justify-end">
              <Button
                type="submit"
                variant="teal-internity"
                disabled={isSubmitting || createMutation.isPending || isBranchLoading}
                isLoading={isSubmitting || createMutation.isPending}
                className="flex items-center gap-2"
              >
                <Save size={14} />
                Simpan Geofence
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
