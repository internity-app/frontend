"use client";

import React, { useEffect, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyBranchSchema, CompanyBranchInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import dynamic from "next/dynamic";

import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Save, Building2, MapPin, ShieldAlert, RefreshCw } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { HOLIDAY_POLICY_OPTIONS } from "@/constants";
import { ROLE_IDS } from "@/constants/roles";
import { useCompanyBranchDetailQuery } from "@/hooks/queries/company/branchesQueries";
import { useUpdateCompanyBranchMutation } from "@/hooks/mutations/company/branchesMutations";

const MapPicker = dynamic(() => import("@/components/ui/MapPicker"), { ssr: false });

export default function EditCompanyBranchPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const branchId = resolvedParams.id;
  const { hasPermission, hasRole, hasRoleType, user, isLoading: authLoading } = useAuthStore();

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole(ROLE_IDS.SUPER_ADMIN) || hasRoleType("school");

  const companyId =
    isSchoolManagement && queryCompanyId
      ? Number(queryCompanyId)
      : Number(
          user?.company_id ||
            user?.profile?.company_id ||
            user?.company_supervisor?.company_id
        ) || undefined;

  const canUpdate = hasPermission("company-branches:update");

  const { data: branchDetail, isLoading } = useCompanyBranchDetailQuery(branchId, !authLoading);
  const updateBranchMutation = useUpdateCompanyBranchMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyBranchInput>({
    resolver: zodResolver(companyBranchSchema),
    defaultValues: {
      name: "",
      address: "",
      latitude: 0,
      longitude: 0,
      geofence_radius: 50,
      holiday_policy: "AllHolidays",
    },
  });

  const watchedLatitude = useWatch({ control, name: "latitude" });
  const watchedLongitude = useWatch({ control, name: "longitude" });
  const watchedRadius = useWatch({ control, name: "geofence_radius" });


  useEffect(() => {
    if (branchDetail) {
      setValue("name", branchDetail.name ?? "");
      setValue("address", branchDetail.address ?? "");
      setValue("latitude", branchDetail.latitude ? Number(branchDetail.latitude) : 0);
      setValue("longitude", branchDetail.longitude ? Number(branchDetail.longitude) : 0);
      setValue(
        "geofence_radius",
        branchDetail.geofence_radius !== null && branchDetail.geofence_radius !== undefined
          ? Number(branchDetail.geofence_radius)
          : 50
      );
      setValue("holiday_policy", branchDetail.holiday_policy ?? "AllHolidays");
    }
  }, [branchDetail, setValue]);

  const onSubmit = async (data: CompanyBranchInput) => {
    if (!branchId) return;

    try {
      const payload: Record<string, string | number | boolean | null | undefined | string[]> = {
        company_id: companyId,
        name: data.name.trim(),
        address: data.address?.trim(),
        latitude: data.latitude ? Number(data.latitude) : undefined,
        longitude: data.longitude ? Number(data.longitude) : undefined,
        geofence_radius: data.geofence_radius ? Number(data.geofence_radius) : undefined,
        holiday_policy: data.holiday_policy,
      };

      await updateBranchMutation.mutateAsync({
        id: branchId,
        payload,
      });

      router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches");
    } catch {
      // Error handled by global interceptor
    }
  };

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/branches">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy-internity">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button variant="teal-internity" size="sm" onClick={() => router.push("/dashboard/school/companies")}>
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-slate-500/70" />
        <span className="text-xs font-medium">Memuat data kantor cabang...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/branches">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Formulir Edit Kantor Cabang"
          subtitle="Perbarui titik lokasi kantor cabang dan zona geofencing lokasi presensi."
          backUrl={isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches"}
          icon={Building2}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm w-full">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Nama Kantor Cabang *"
                  id="name"
                  {...register("name")}
                  error={errors.name?.message}
                  placeholder="e.g. Kantor Cabang Bandung"
                />
              </div>

              <div className="sm:col-span-2">
                <Textarea
                  label="Alamat Lengkap Kantor *"
                  id="address"
                  {...register("address")}
                  error={errors.address?.message}
                  placeholder="Tuliskan jalan, kota, provinsi, dan kode pos..."
                  rows={3}
                />
              </div>

              <div className="sm:col-span-2">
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

              <Input
                label="Koordinat Latitude GPS *"
                id="latitude"
                type="number"
                step="any"
                {...register("latitude", { valueAsNumber: true })}
                error={errors.latitude?.message}
                placeholder="e.g. -6.917464"
              />

              <Input
                label="Koordinat Longitude GPS *"
                id="longitude"
                type="number"
                step="any"
                {...register("longitude", { valueAsNumber: true })}
                error={errors.longitude?.message}
                placeholder="e.g. 107.619122"
              />

              <Input
                label="Radius Geofence (Meter)"
                id="geofence_radius"
                type="number"
                min="1"
                {...register("geofence_radius", { valueAsNumber: true })}
                error={errors.geofence_radius?.message}
                placeholder="e.g. 50"
              />

              <div className="space-y-1.5 w-full">
                <Select
                  id="holiday_policy"
                  label="Kebijakan Hari Libur Cabang *"
                  {...register("holiday_policy")}
                  error={errors.holiday_policy?.message}
                  options={HOLIDAY_POLICY_OPTIONS}
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
              <p className="text-sm text-slate-500 flex items-center gap-1.5">
                <MapPin size={16} className="text-slate-500" />
                Radius menentukan jangkauan absensi siswa di cabang tersebut.
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    router.push(
                      isSchoolManagement
                        ? `/dashboard/company/branches?company_id=${companyId}`
                        : "/dashboard/company/branches"
                    )
                  }
                  disabled={updateBranchMutation.isPending}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="teal-internity"
                  className="flex items-center gap-1.5 cursor-pointer"
                  isLoading={updateBranchMutation.isPending}
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}

