"use client";

import React, { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { guardianProfileSchema, GuardianProfileInput } from "@/schemas";
import { Users, Save, RefreshCw } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { useGuardianDetailQuery } from '@/hooks/queries/school/guardiansQueries';
import { useUpdateGuardianMutation } from '@/hooks/mutations/school/guardiansMutations';

const RELATIONSHIP_OPTIONS = [
  { value: "Orang Tua / Wali", label: "Orang Tua / Wali" },
  { value: "Ayah", label: "Ayah" },
  { value: "Ibu", label: "Ibu" },
  { value: "Wali", label: "Wali" },
];

export default function EditGuardianPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const guardianId = resolvedParams.id;
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("guardians:update");


  const { data: guardianData, isLoading } = useGuardianDetailQuery(guardianId);
  const updateGuardianMutation = useUpdateGuardianMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<GuardianProfileInput>({
    resolver: zodResolver(guardianProfileSchema),
    defaultValues: {
      username: "",
      full_name: "",
      email: "",
      phone_number: "",
      password: "",
      relationship: "Orang Tua / Wali",
      address: "",
    },
  });

  const watchedRelationship = useWatch({ control, name: "relationship" });

  useEffect(() => {
    if (guardianData) {
      reset({
        username: guardianData.username || "",
        full_name: guardianData.full_name || "",
        email: guardianData.email || "",
        phone_number: guardianData.phone_number || "",
        password: "",
        relationship: guardianData.relationship || "Orang Tua / Wali",
        address: guardianData.address || "",
      });
    }
  }, [guardianData, reset]);

  const onSubmit = async (data: GuardianProfileInput) => {
    try {
      await updateGuardianMutation.mutateAsync({
        id: guardianId,
        payload: {
          username: data.username.trim(),
          full_name: data.full_name.trim(),
          email: data.email.trim(),
          phone_number: data.phone_number ? data.phone_number.trim() : "",
          relationship: data.relationship || "Orang Tua / Wali",
          address: data.address ? data.address.trim() : "",
          ...(data.password && data.password.trim() ? { password: data.password.trim() } : {}),
        },
      });

      router.push("/dashboard/school/guardians");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-teal-internity" />
        <span className="text-xs font-medium">Memuat data wali murid...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/guardians">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Ubah Data Wali Murid"
          subtitle="Ubah profil akun wali murid."
          backUrl="/dashboard/school/guardians"
          icon={Users}
        />

        <div className="border border-slate-200 bg-white rounded-lg p-6 shadow-2xs">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="space-y-5">
              <h2 className="text-xs font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-3">
                Informasi Akun Wali
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Username *"
                  id="username"
                  {...register("username")}
                  error={errors.username?.message}
                  placeholder="Contoh: wali.ahmad"
                />

                <Input
                  label="Nama Lengkap *"
                  id="full_name"
                  {...register("full_name")}
                  error={errors.full_name?.message}
                  placeholder="Nama lengkap"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  type="email"
                  label="Email *"
                  id="email"
                  {...register("email")}
                  error={errors.email?.message}
                  placeholder="contoh@domain.com"
                />

                <Input
                  label="Nomor HP / WhatsApp *"
                  id="phone_number"
                  {...register("phone_number")}
                  error={errors.phone_number?.message}
                  placeholder="081234567890"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  type="password"
                  label="Kata Sandi Baru (Kosongkan jika tidak ingin mengubah)"
                  id="password"
                  {...register("password")}
                  error={errors.password?.message}
                  placeholder="Kata sandi baru..."
                />

                <Input
                  label="Konfirmasi Kata Sandi"
                  type="password"
                  id="password_confirmation"
                  {...register("password_confirmation")}
                  error={errors.password_confirmation?.message}
                  placeholder="Ulangi kata sandi"
                />

              </div>
                <Select
                  label="Hubungan Keluarga *"
                  id="relationship"
                  value={watchedRelationship || "Orang Tua / Wali"}
                  onChange={(e) => setValue("relationship", e.target.value)}
                  options={RELATIONSHIP_OPTIONS}
                  error={errors.relationship?.message}
                />
            </div>

            <div className="space-y-5 pt-4 border-t border-slate-200">
              <h2 className="text-xs font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-3">
                Informasi Profil Tambahan (Opsional)
              </h2>

              <div>
                <Input
                  label="Alamat Tempat Tinggal"
                  id="address"
                  {...register("address")}
                  error={errors.address?.message}
                  placeholder="Jl. Merdeka No. 123, Kota Bandung"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/school/guardians")} disabled={updateGuardianMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="teal-internity" isLoading={updateGuardianMutation.isPending} className="gap-2 cursor-pointer">
                  <Save size={14} />
                  Perbarui Wali Murid
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
