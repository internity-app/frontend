"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Users, Save } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { guardianService } from "@/services";
import { CreateGuardianPayload } from "@/types";

export default function CreateGuardianPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Tambah Wali Murid Baru");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [formData, setFormData] = useState<CreateGuardianPayload>({
    username: "",
    full_name: "",
    email: "",
    phone_number: "",
    password: "",
    relationship: "Orang Tua / Wali",
    address: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: CreateGuardianPayload) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev: Record<string, string>) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};
    if (!formData.username) newErrors.username = "Username wajib diisi";
    if (!formData.full_name) newErrors.full_name = "Nama lengkap wajib diisi";
    if (!formData.email) newErrors.email = "Email wajib diisi";
    if (!formData.password || formData.password.length < 8) newErrors.password = "Kata sandi minimal 8 karakter";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      await guardianService.createGuardian(formData);
      router.push("/dashboard/guardians");
    } catch (err: unknown) {
      console.error("Gagal membuat data wali:", err);
      const axiosErr = err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } };
      const serverErr = axiosErr.response?.data?.errors;
      if (serverErr && typeof serverErr === "object") {
        const formatted: Record<string, string> = {};
        Object.keys(serverErr).forEach((k) => {
          const fieldErrors = serverErr[k];
          if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
            formatted[k] = fieldErrors[0];
          }
        });
        setErrors(formatted);
      } else {
        setErrors({ form: axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan wali murid." });
      }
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
          <form onSubmit={handleSubmit} className="space-y-5">
            {errors.form && (
              <div className="mb-5 p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
                {errors.form}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Username Login *"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Contoh: wali_ahmad"
                error={errors.username}
              />

              <Input
                label="Nama Lengkap Wali Murid *"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Contoh: Bambang Supriyadi"
                error={errors.full_name}
              />

              <Input
                label="Email Wali Murid *"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="bambang@gmail.com"
                error={errors.email}
              />

              <Input
                label="Nomor Telepon / WhatsApp"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                placeholder="081234567890"
                error={errors.phone_number}
              />

              <Input
                label="Kata Sandi Login *"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimal 8 karakter"
                error={errors.password}
              />

              <Input
                label="Hubungan dengan Siswa"
                name="relationship"
                value={formData.relationship}
                onChange={handleChange}
                placeholder="Ayah / Ibu / Wali"
                error={errors.relationship}
              />

              <div className="md:col-span-2">
                <Input
                  label="Alamat Tempat Tinggal"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Jl. Merdeka No. 123, Kota Bandung"
                  error={errors.address}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/guardians")}>
                Batal
              </Button>
              <Button type="submit" variant="solid" isLoading={isSubmitting} className="gap-2">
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
