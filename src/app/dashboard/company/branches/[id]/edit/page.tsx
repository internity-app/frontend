"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
import { Save, Building2, MapPin, ShieldAlert, RefreshCw } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { HOLIDAY_POLICY_OPTIONS } from "@/constants";
import { useCompanyBranchDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyBranchMutation } from "@/hooks/mutations/useCompanyMutations";

export default function EditCompanyBranchPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const branchId = resolvedParams.id;
  const { hasPermission, hasRole, hasRoleType, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school");

  const userRec = user as unknown as Record<string, unknown> | null;
  const companyId =
    isSchoolManagement && queryCompanyId
      ? Number(queryCompanyId)
      : Number(
          userRec?.company_id ||
            (userRec?.profile as Record<string, unknown>)?.company_id ||
            (userRec?.company_supervisor as Record<string, unknown>)?.company_id ||
            (userRec?.companySupervisor as Record<string, unknown>)?.company_id
        ) || undefined;

  const [holidayPolicy, setHolidayPolicy] = useState("AllHolidays");
  const canUpdate = hasPermission("company-branches:update");

  const { data: branchDetail, isLoading } = useCompanyBranchDetailQuery(branchId, !authLoading);
  const updateBranchMutation = useUpdateCompanyBranchMutation();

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
    if (branchDetail) {
      const data = branchDetail as unknown as Record<string, unknown>;
      setValue("name", (data.name as string) ?? "");
      setValue("address", (data.address as string) ?? "");
      setValue("latitude", data.latitude ? Number(data.latitude) : 0);
      setValue("longitude", data.longitude ? Number(data.longitude) : 0);
      setValue(
        "radius_meters",
        data.geofence_radius !== null && data.geofence_radius !== undefined
          ? Number(data.geofence_radius)
          : 50
      );
      setHolidayPolicy((data.holiday_policy as string) ?? "AllHolidays");
    }
  }, [branchDetail, setValue]);

  const onSubmit = async (data: CompanyBranchInput) => {
    if (!branchId) return;

    try {
      const payload: Record<string, unknown> = {
        company_id: companyId,
        name: data.name.trim(),
        address: data.address.trim(),
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        geofence_radius: Number(data.radius_meters),
        holiday_policy: holidayPolicy,
      };

      await updateBranchMutation.mutateAsync({
        id: branchId,
        payload,
      });

      sessionStorage.setItem("alert_message_success", `Kantor cabang '${data.name.trim()}' berhasil diperbarui.`);
      router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches");
    } catch (err: unknown) {
      console.error("Gagal memperbarui cabang:", err);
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
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-zinc-400" />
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

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm w-full">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit, (formErrors) => {
              const firstKey = Object.keys(formErrors)[0];
              const firstErr = formErrors[firstKey as keyof typeof formErrors];
              if (firstErr?.message) {
                toast.error(String(firstErr.message));
              } else {
                toast.error("Mohon periksa kembali kelengkapan form.");
              }
            })}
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

            <div className="border-t border-border pt-4 flex items-center justify-between">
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
                  disabled={updateBranchMutation.isPending}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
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
