"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyBranchSchema, CompanyBranchInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { companyService } from "@/services";
import { Save, Building2, MapPin, ShieldAlert } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { HOLIDAY_POLICY_OPTIONS } from "@/constants";

export default function EditCompanyBranchPage() {
  const { hasPermission, hasRole, hasRoleType, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const branchId = params?.id ? Number(params.id) : null;
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school");

  const companyId =
    isSchoolManagement && queryCompanyId
      ? Number(queryCompanyId)
      : (user?.profile?.company_id as number | undefined);

  const [isLoading, setIsLoading] = useState(true);
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [holidayPolicy, setHolidayPolicy] = useState("AllHolidays");

  const canUpdate = hasPermission("company-branches:update");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompanyBranchInput>({
    resolver: zodResolver(companyBranchSchema),
    defaultValues: {
      name: "",
      address: "",
      latitude: 0,
      longitude: 0,
      radius_meters: 50,
      is_active: true,
    },
  });

  useEffect(() => {
    setHeaderTitle("Cabang Perusahaan > Edit Cabang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (!branchId || authLoading) return;
    let isMounted = true;

    const fetchBranchDetail = async () => {
      try {
        setIsLoading(true);
        const res = await companyService.getBranchById(branchId);
        const data = res.data?.data || res.data;
        if (!isMounted) return;

        setValue("name", data.name ?? "");
        setValue("address", data.address ?? "");
        setValue("latitude", data.latitude ? Number(data.latitude) : 0);
        setValue("longitude", data.longitude ? Number(data.longitude) : 0);
        setValue("radius_meters", data.geofence_radius !== null && data.geofence_radius !== undefined ? Number(data.geofence_radius) : 50);
        setHolidayPolicy(data.holiday_policy ?? "AllHolidays");
      } catch (err: unknown) {
        console.error(err);
        toast.error(getErrorMessage(err));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchBranchDetail();
    return () => {
      isMounted = false;
    };
  }, [branchId, authLoading, setValue]);

  const onSubmit = async (data: CompanyBranchInput) => {
    if (isSavingRef.current || !branchId) return;
    isSavingRef.current = true;
    setIsSaving(true);

    try {
      const payload: Record<string, unknown> = {
        company_id: companyId,
        name: data.name.trim(),
        address: data.address.trim(),
        latitude: data.latitude,
        longitude: data.longitude,
        geofence_radius: data.radius_meters,
        holiday_policy: holidayPolicy,
      };

      await companyService.updateBranch(branchId, payload);

      sessionStorage.setItem("alert_message_success", `Kantor cabang '${data.name.trim()}' berhasil diperbarui.`);
      router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches");
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/branches">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/companies")}>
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
      <div className="p-12 text-center text-text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat data kantor cabang...</p>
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

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm w-full">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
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

              <Input
                label="Koordinat Latitude GPS *"
                id="latitude"
                type="number"
                step="any"
                {...register("latitude")}
                error={errors.latitude?.message}
                placeholder="e.g. -6.917464"
              />

              <Input
                label="Koordinat Longitude GPS *"
                id="longitude"
                type="number"
                step="any"
                {...register("longitude")}
                error={errors.longitude?.message}
                placeholder="e.g. 107.619122"
              />

              <Input
                label="Radius Geofence (Meter) *"
                id="radius"
                type="number"
                min="10"
                {...register("radius_meters")}
                error={errors.radius_meters?.message}
                placeholder="e.g. 50"
              />

              <div className="space-y-1.5 w-full">
                <Select
                  id="holidayPolicy"
                  label="Kebijakan Hari Libur Cabang *"
                  value={holidayPolicy}
                  onChange={(e) => setHolidayPolicy(e.target.value)}
                  options={HOLIDAY_POLICY_OPTIONS}
                />
              </div>
            </div>

            <div className="border-t border-zinc-200 pt-4 flex items-center justify-between">
              <p className="text-sm text-zinc-400 flex items-center gap-1.5">
                <MapPin size={16} className="text-zinc-400" />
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
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
                  className="bg-primary hover:bg-primary-hover text-white flex items-center gap-1.5"
                  disabled={isSaving}
                  isLoading={isSaving}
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
