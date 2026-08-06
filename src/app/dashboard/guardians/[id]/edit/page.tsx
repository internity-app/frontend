"use client";

import React, { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { guardianProfileSchema, GuardianProfileInput } from "@/schemas";
import { Users, Save, RefreshCw } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { toast } from "@/lib/toast";
import { useGuardianDetailQuery } from "@/hooks/queries/useGuardianQueries";
import { useUpdateGuardianMutation } from "@/hooks/mutations/useGuardianMutations";

export default function EditGuardianPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const guardianId = resolvedParams.id;
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission("guardians:update");

  useEffect(() => {
    setHeaderTitle("Edit Data Wali Murid");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const { data: guardianData, isLoading } = useGuardianDetailQuery(guardianId);
  const updateGuardianMutation = useUpdateGuardianMutation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<GuardianProfileInput>({
    resolver: zodResolver(guardianProfileSchema),
    defaultValues: {
      username: "",
      full_name: "",
      email: "",
      phone_number: "",
      password: "",
      nik: "",
      occupation: "",
      address: "",
    },
  });

  useEffect(() => {
    if (guardianData) {
      const data = guardianData as unknown as Record<string, unknown>;
      const userRec = data.user as Record<string, unknown> | undefined;
      setValue("username", (data.username as string) || (userRec?.username as string) || "");
      setValue("full_name", (data.full_name as string) || (userRec?.full_name as string) || "");
      setValue("email", (data.email as string) || (userRec?.email as string) || "");
      setValue("phone_number", (data.phone_number as string) || (userRec?.phone_number as string) || "");
      setValue("nik", (data.nik as string) || "");
      setValue("occupation", (data.occupation as string) || "");
      setValue("address", (data.address as string) || "");
    }
  }, [guardianData, setValue]);

  const onSubmit = async (data: GuardianProfileInput) => {
    try {
      await updateGuardianMutation.mutateAsync({
        id: guardianId,
        payload: {
          username: data.username.trim(),
          full_name: data.full_name.trim(),
          email: data.email.trim(),
          phone_number: data.phone_number ? data.phone_number.trim() : "",
          address: data.address ? data.address.trim() : "",
          nik: data.nik ? data.nik.trim() : "",
          occupation: data.occupation ? data.occupation.trim() : "",
          ...(data.password && data.password.trim() ? { password: data.password.trim() } : {}),
        },
      });

      router.push("/dashboard/guardians");
    } catch (err: unknown) {
      console.error("Gagal memperbarui wali murid:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-zinc-400" />
        <span className="text-xs font-medium">Memuat data wali murid...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/guardians">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Ubah Data Wali Murid"
          subtitle="Ubah profil akun wali murid."
          backUrl="/dashboard/guardians"
          icon={Users}
        />

        <div className="border border-border bg-white rounded-lg p-6 shadow-xs">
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
            <div className="space-y-5">
              <h2 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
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

              <Input
                type="password"
                label="Kata Sandi Baru (Kosongkan jika tidak ingin mengubah)"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Kata sandi baru..."
              />
            </div>

            <div className="space-y-5 pt-4 border-t border-border">
              <h2 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
                Informasi Profil Wali (Opsional)
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="NIK (Nomor Induk Kependudukan)"
                  id="nik"
                  {...register("nik")}
                  error={errors.nik?.message}
                  placeholder="16 digit NIK"
                />

                <Input
                  label="Pekerjaan"
                  id="occupation"
                  {...register("occupation")}
                  error={errors.occupation?.message}
                  placeholder="Pegawai Swasta / PNS / Wiraswasta"
                />
              </div>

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

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/guardians")} disabled={updateGuardianMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="solid" isLoading={updateGuardianMutation.isPending} className="gap-2 cursor-pointer">
                  <Save size={16} />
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
