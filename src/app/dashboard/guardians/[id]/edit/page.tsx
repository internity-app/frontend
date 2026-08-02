"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Users, Save, RefreshCw } from "lucide-react";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { guardianService } from "@/services";
import { UpdateGuardianPayload } from "@/types";

export default function EditGuardianPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const guardianId = resolvedParams.id;
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Edit Data Wali Murid");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [formData, setFormData] = useState<UpdateGuardianPayload>({
    full_name: "",
    email: "",
    phone_number: "",
    password: "",
    relationship: "",
    address: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchGuardian = async () => {
      try {
        setIsLoading(true);
        const res = await guardianService.getGuardianById(guardianId);
        if (!isMounted) return;
        const g = res.data?.data || res.data;
        if (g) {
          setFormData({
            full_name: g.full_name || g.user?.full_name || "",
            email: g.email || g.user?.email || "",
            phone_number: g.phone_number || g.user?.phone_number || "",
            relationship: g.relationship || "Orang Tua / Wali",
            address: g.address || "",
          });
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
  }, [guardianId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: UpdateGuardianPayload) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev: Record<string, string>) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};
    if (!formData.full_name) newErrors.full_name = "Nama lengkap wajib diisi";
    if (!formData.email) newErrors.email = "Email wajib diisi";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: UpdateGuardianPayload = { ...formData };
      if (!payload.password) delete payload.password;

      await guardianService.updateGuardian(guardianId, payload);
      router.push("/dashboard/guardians");
    } catch (err: unknown) {
      console.error("Gagal memperbarui data wali:", err);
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
        setErrors({ form: axiosErr.response?.data?.message || "Terjadi kesalahan saat memperbarui wali murid." });
      }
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
          <form onSubmit={handleSubmit} className="space-y-5">
            {errors.form && (
              <div className="mb-5 p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
                {errors.form}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                value={formData.phone_number || ""}
                onChange={handleChange}
                placeholder="081234567890"
                error={errors.phone_number}
              />

              <Input
                label="Kata Sandi Baru (Kosongkan jika tidak diubah)"
                type="password"
                name="password"
                value={formData.password || ""}
                onChange={handleChange}
                placeholder="Password baru minimal 8 karakter"
                error={errors.password}
              />

              <Input
                label="Hubungan dengan Siswa"
                name="relationship"
                value={formData.relationship || ""}
                onChange={handleChange}
                placeholder="Ayah / Ibu / Wali"
                error={errors.relationship}
              />

              <div className="md:col-span-2">
                <Input
                  label="Alamat Tempat Tinggal"
                  name="address"
                  value={formData.address || ""}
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
                Perbarui Wali Murid
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
