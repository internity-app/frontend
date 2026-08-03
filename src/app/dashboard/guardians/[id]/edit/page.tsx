"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { guardianProfileSchema, GuardianProfileInput } from "@/schemas";
import { Users, Save, RefreshCw } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { guardianService } from "@/services";
import { Guardian } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function EditGuardianPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const guardianId = resolvedParams.id;
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Edit Data Wali Murid");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      is_active: true,
    },
  });

  useEffect(() => {
    let isMounted = true;
    const fetchGuardian = async () => {
      try {
        setIsLoading(true);
        const res = await guardianService.getGuardianById(guardianId);
        if (!isMounted) return;
        const g = (res.data?.data || res.data) as Guardian;
        if (g) {
          setValue("full_name", g.full_name || g.user?.full_name || "");
          setValue("username", g.user?.username || "");
          setValue("email", g.email || g.user?.email || "");
          setValue("phone_number", g.phone_number || g.user?.phone_number || "");
          setValue("occupation", ((g as unknown as Record<string, unknown>).occupation as string) || "");
          setValue("address", g.address || "");
        }
      } catch (err) {
        console.error("Gagal memuat detail wali murid:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchGuardian();
    return () => {
      isMounted = false;
    };
  }, [guardianId, setValue]);

  const onSubmit = async (data: GuardianProfileInput) => {
    try {
      setIsSubmitting(true);
      const payload: Record<string, unknown> = {
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number ? data.phone_number.trim() : "",
        relationship: "Orang Tua / Wali",
        address: data.address ? data.address.trim() : "",
      };

      if (data.password) {
        payload.password = data.password;
      }

      await guardianService.updateGuardian(guardianId, payload);
      sessionStorage.setItem("alert_message_success", `Wali murid '${data.full_name.trim()}' berhasil diperbarui.`);
      router.push("/dashboard/guardians");
    } catch (err: unknown) {
      console.error("Gagal memperbarui data wali:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-semibold text-text-muted">Memuat data wali murid...</span>
      </div>
    );
  }

  return (
    <PermissionGate permission="guardians:update">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Data Wali Murid"
          subtitle="Perbarui informasi profil dan kontak orang tua/wali siswa."
          backUrl="/dashboard/guardians"
          icon={Users}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Nama Lengkap Wali Murid *"
                id="full_name"
                {...register("full_name")}
                error={errors.full_name?.message}
                placeholder="Contoh: Bambang Supriyadi"
              />

              <Input
                label="Username Login *"
                disabled
                id="username"
                {...register("username")}
                className="bg-zinc-50 cursor-not-allowed opacity-80 font-semibold"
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
                label="Kata Sandi Baru (Kosongkan jika tidak diubah)"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Password baru minimal 6 karakter"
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
                Perbarui Wali Murid
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
