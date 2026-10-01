"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyBranchSchema, CompanyBranchInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import dynamic from "next/dynamic";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Building2, Save, MapPin, ShieldAlert } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { HOLIDAY_POLICY_OPTIONS } from "@/constants";
import { ROLE_IDS } from "@/constants/roles";
import { useCreateCompanyBranchMutation } from "@/hooks/mutations/company/branchesMutations";

const MapPicker = dynamic(() => import("@/components/ui/MapPicker"), { ssr: false });

export default function CreateCompanyBranchPage() {
  const { user, hasRole, hasRoleType, hasPermission, isLoading: authLoading } = useAuthStore();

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

  const canCreate = hasPermission("company-branches:create");
  const createBranchMutation = useCreateCompanyBranchMutation();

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


  const onSubmit = async (data: CompanyBranchInput) => {
    if (!companyId) {
      return;
    }

    try {
      const payload = {
        company_id: companyId,
        name: data.name.trim(),
        address: data.address?.trim(),
        latitude: data.latitude ? Number(data.latitude) : undefined,
        longitude: data.longitude ? Number(data.longitude) : undefined,
        geofence_radius: data.geofence_radius ? Number(data.geofence_radius) : undefined,
        holiday_policy: data.holiday_policy,
      };

      await createBranchMutation.mutateAsync(payload);
      router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches");
    } catch {
    }
  };

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/branches">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-text-muted leading-relaxed">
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

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/branches">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Formulir Pendaftaran Kantor Cabang"
          subtitle="Daftarkan titik lokasi kantor cabang dan zona batas geofence lokasi presensi."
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
                  label="Kebijakan Hari Libur Cabang *"
                  id="holiday_policy"
                  {...register("holiday_policy")}
                  error={errors.holiday_policy?.message}
                  options={HOLIDAY_POLICY_OPTIONS}
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
              <p className="text-sm text-text-muted flex items-center gap-1.5">
                <MapPin size={16} className="text-text-muted" />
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
                  disabled={createBranchMutation.isPending}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="teal-internity"
                  className="flex items-center gap-1.5 cursor-pointer"
                  isLoading={createBranchMutation.isPending}
                >
                  <Save size={14} />
                  Daftarkan Cabang
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}

