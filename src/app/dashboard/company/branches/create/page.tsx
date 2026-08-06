"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyBranchSchema, CompanyBranchInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Building2, Save, MapPin, ShieldAlert } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { HOLIDAY_POLICY_OPTIONS } from "@/constants";
import { useCreateCompanyBranchMutation } from "@/hooks/mutations/useCompanyMutations";

export default function CreateCompanyBranchPage() {
  const { user, hasRole, hasRoleType, hasPermission, isLoading: authLoading } = useAuth();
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

  const canCreate = hasPermission("company-branches:create");
  const createBranchMutation = useCreateCompanyBranchMutation();

  const {
    register,
    handleSubmit,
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

  const [holidayPolicy, setHolidayPolicy] = useState("AllHolidays");

  useEffect(() => {
    setHeaderTitle("Cabang Perusahaan > Tambah Cabang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const onSubmit = async (data: CompanyBranchInput) => {
    if (!companyId) {
      toast.error("ID perusahaan tidak ditemukan.");
      return;
    }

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

      await createBranchMutation.mutateAsync(payload);

      sessionStorage.setItem("alert_message_success", `Kantor cabang '${data.name}' berhasil ditambahkan.`);
      router.push(isSchoolManagement ? `/dashboard/company/branches?company_id=${companyId}` : "/dashboard/company/branches");
    } catch (err: unknown) {
      console.error("Gagal mendaftarkan cabang:", err);
    }
  };

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/branches">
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

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/branches">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Formulir Pendaftaran Kantor Cabang"
          subtitle="Daftarkan titik lokasi kantor cabang dan zona batas geofence lokasi presensi."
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
                  label="Kebijakan Hari Libur Cabang *"
                  id="holidayPolicy"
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
                  disabled={createBranchMutation.isPending}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="solid"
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
