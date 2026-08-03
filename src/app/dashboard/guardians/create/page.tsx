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
import { guardianService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function CreateGuardianPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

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
    <PermissionGate permission="guardians:create">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Wali Murid Baru"
          subtitle="Daftarkan profil akun orang tua/wali siswa ke dalam portal."
          backUrl="/dashboard/guardians"
          icon={Users}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Username Login *"
                id="username"
                {...register("username")}
                error={errors.username?.message}
                placeholder="Contoh: wali_ahmad"
              />

              <Input
                label="Nama Lengkap Wali Murid *"
                id="full_name"
                {...register("full_name")}
                error={errors.full_name?.message}
                placeholder="Contoh: Bambang Supriyadi"
              />

              <Input
                label="Email Wali Murid *"
                type="email"
                id="email"
                {...register("email")}
                error={errors.email?.message}
                placeholder="bambang@gmail.com"
              />

              <Input
                label="Nomor Telepon / WhatsApp *"
                type="tel"
                id="phone_number"
                {...register("phone_number")}
                error={errors.phone_number?.message}
                placeholder="081234567890"
              />

              <Input
                label="Kata Sandi Login *"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Minimal 6 karakter"
              />

              <Input
                label="Pekerjaan Orang Tua / Wali"
                id="occupation"
                {...register("occupation")}
                error={errors.occupation?.message}
                placeholder="Pegawai Swasta / PNS / Wiraswasta"
              />

              <div className="md:col-span-2">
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
              <Button type="submit" variant="solid" isLoading={isSubmitting} className="gap-2 cursor-pointer">
                <Save size={16} />
                Simpan Wali Murid
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
