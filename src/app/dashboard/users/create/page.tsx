"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import { ArrowLeft, UserPlus, RefreshCw, Plus } from "lucide-react";

export default function CreateUserPage() {
  const { hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // State untuk data peran dan loading
  const [assignableRoles, setAssignableRoles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Kolom isian formulir
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  // Batasi akses: Hanya role terpilih yang boleh masuk
  useEffect(() => {
    if (!authLoading) {
      const allowed = 
        hasRole("Super Admin") || 
        hasRole("Kepala Sekolah") || 
        hasRole("Hubin") || 
        hasRole("Kaprog/Kaprodi") || 
        hasRole("Admin Perusahaan");
        
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasRole, router]);

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Manajemen Pengguna > Tambah Pengguna");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Ambil peran yang dapat dipilih dari backend
  useEffect(() => {
    async function loadRoles() {
      try {
        setIsLoading(true);
        const res = await api.get("/admin/assignable-roles");
        setAssignableRoles(res.data);
        if (res.data.length > 0) {
          setRoleId(res.data[0].id.toString());
        }
      } catch (err) {
        console.error("Failed to load assignable roles:", err);
      } finally {
        setIsLoading(false);
      }
    }
    if (!authLoading) {
      loadRoles();
    }
  }, [authLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await api.post("/admin/users", {
        username,
        full_name: fullName,
        email,
        phone_number: phone || null,
        password,
        role_id: parseInt(roleId)
      });

      setAlertConfig({
        isOpen: true,
        title: "Berhasil",
        message: "Akun pengguna baru berhasil didaftarkan!",
        type: "success",
        onConfirm: () => {
          setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
          router.push("/dashboard/users");
        }
      });
    } catch (err: any) {
      console.error("Failed to create user:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan pada server.");
      showErrorAlert(errorText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const showErrorAlert = (message: string) => {
    setAlertConfig({
      isOpen: true,
      title: "Gagal Menambah Pengguna",
      message,
      type: "error",
      onConfirm: closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  const roleOptions = assignableRoles.map(r => ({
    value: r.id.toString(),
    label: r.name
  }));

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onConfirm || closeAlert}
      />

      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/users")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
          title="Kembali ke Daftar Pengguna"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <UserPlus size={18} className="text-zinc-500" />
            Tambah Pengguna Baru
          </h2>
          <p className="text-xs text-zinc-500 leading-normal">
            Daftarkan akun pengguna baru dan petakan peran otorisasi sistem mereka.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            
            <Input
              label="Nama Lengkap"
              required
              id="full_name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama lengkap pengguna"
            />

            <Input
              label="Username"
              required
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username_unik"
            />

            <Input
              label="Alamat Email"
              type="email"
              required
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@sekolah.sch.id"
            />

            <Input
              label="Nomor Telepon"
              type="tel"
              id="phone_number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
            />

            {roleOptions.length > 0 && (
              <Select
                label="Peran (Role)"
                required
                id="role_id"
                value={roleId}
                options={roleOptions}
                onChange={(e) => setRoleId(e.target.value)}
              />
            )}

            <Input
              label="Kata Sandi"
              type="password"
              required
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
            />

          </div>

          <div className="flex justify-end gap-2 border-t border-zinc-150 pt-4 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/users")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              disabled={isSubmitting}
              isLoading={isSubmitting}
              className="flex items-center gap-1.5"
            >
              <Plus size={14} />
              Tambah Akun
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
