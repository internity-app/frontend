"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { guardianProfileSchema, GuardianProfileInput } from "@/schemas";
import { Users, Save } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { useAuth } from "@/context/AuthContext";
import { guardianService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function CreateGuardianPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("guardians:create");

  useEffect(() => {
    setHeaderTitle("Tambah Wali Murid Baru");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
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
      is_active: true,
    },
  });

  const onSubmit = async (data: GuardianProfileInput) => {
    try {
      setIsSubmitting(true);
      const payload = {
        username: data.username.trim(),
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number ? data.phone_number.trim() : "",
        password: data.password,
        relationship: "Orang Tua / Wali",
        address: data.address ? data.address.trim() : "",
        nik: data.nik ? data.nik.trim() : "",
        occupation: data.occupation ? data.occupation.trim() : "",
        is_active: true,
      };

      await guardianService.createGuardian(payload);
      sessionStorage.setItem("alert_message_success", `Wali murid '${data.full_name.trim()}' berhasil ditambahkan.`);
      router.push("/dashboard/guardians");
    } catch (err: unknown) {
      console.error("Gagal membuat data wali:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate canAccess={canCreate}>
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Wali Murid Baru"
          subtitle="Buat akun wali murid baru untuk pemantauan presensi dan jurnal magang."
          backUrl="/dashboard/guardians"
          icon={Users}
        />

        <div className="border border-border bg-white rounded-lg p-6 shadow-xs">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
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
                  placeholder="Nama lengkap beserta gelar jika ada"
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
                label="Kata Sandi *"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Minimal 6 karakter"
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
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/guardians")}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button type="submit" variant="solid" isLoading={isSubmitting} className="gap-2 cursor-pointer">
                  <Save size={16} />
                  Simpan Wali Murid
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
