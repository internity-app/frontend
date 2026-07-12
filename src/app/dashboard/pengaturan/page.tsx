"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { 
  User, 
  Settings, 
  Key,
  BadgeCheck,
  Lock,
  Shield
} from "lucide-react";

export default function PengaturanPage() {
  const { user } = useAuth();
  const { setHeaderTitle } = useLayout();

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    setHeaderTitle("Pengaturan Sistem");
    if (user) {
      setFullName(user.full_name || "");
      setUsername(user.username || "");
      setEmail(user.email || "");
      setPhone(user.phone_number || "");
    }
    return () => setHeaderTitle("");
  }, [user, setHeaderTitle]);

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  const roleName = user?.roles && user.roles.length > 0 ? user.roles[0].name : "Peran Pengguna";

  return (
    <div className="space-y-6">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onConfirm || closeAlert}
      />

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row items-center gap-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-500">
          <User size={36} strokeWidth={1.5} />
        </div>
        <div className="text-center sm:text-left space-y-1.5">
          <h2 className="text-lg font-bold text-zinc-950 tracking-tight">
            {user?.full_name || "Nama Pengguna"}
          </h2>
          <p className="text-xs text-zinc-500 font-medium">
            Username: @{user?.username || "username"}
          </p>
          <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 pt-1">
            <span className="inline-flex items-center gap-1 rounded bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-white uppercase tracking-wider">
              <Shield size={10} />
              {roleName}
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
              ID: #{user?.id || "0"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-7 space-y-6">
          <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
            <Settings size={16} className="text-zinc-500" />
            Informasi Profil Akun
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Detail Identitas Diri (Hanya-Baca)
              </h4>
              <span className="text-[10px] font-semibold text-zinc-500 bg-zinc-50 border border-zinc-200 rounded px-2 py-0.5">
                Managed by Admin
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Nama Lengkap"
                disabled
                id="full_name"
                value={fullName}
                className="bg-zinc-100 cursor-not-allowed opacity-80"
              />
              <Input
                label="Username"
                disabled
                id="username"
                value={username}
                className="bg-zinc-100 cursor-not-allowed opacity-80"
              />
              <Input
                label="Alamat Email"
                disabled
                id="email"
                value={email}
                className="bg-zinc-100 cursor-not-allowed opacity-80"
              />
              <Input
                label="Nomor Telepon"
                disabled
                id="phone"
                value={phone || "Belum diatur"}
                className="bg-zinc-100 cursor-not-allowed opacity-80"
              />
            </div>
          </div>

          <div className="flex items-start gap-2 rounded bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 leading-relaxed">
            <Lock size={16} className="shrink-0 mt-0.5 text-amber-600" />
            <span>
              Perubahan profil diri serta penggantian kata sandi untuk saat ini hanya dapat dikonfigurasi melalui Administrator (Super Admin) sekolah demi kepatuhan kebijakan keamanan data PKL.
            </span>
          </div>
        </div>
 
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-5 space-y-4">
          <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
            <Key size={16} className="text-zinc-500" />
            Hak Akses Aktif (RBAC)
          </h3>

          <p className="text-xs text-zinc-600 font-medium leading-normal">
            Daftar kode otorisasi <b>permissions</b> yang disematkan pada peran Anda untuk mengakses menu dashboard.
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1 overflow-y-auto max-h-[220px] p-1 border border-zinc-100 rounded-md bg-zinc-50/50">
            {user?.permissions && user.permissions.length > 0 ? (
              user.permissions.map((perm) => (
                <span 
                  key={perm}
                  className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2.5 py-1 text-xs font-mono font-bold text-zinc-700 select-all"
                >
                  <BadgeCheck size={12} className="text-zinc-500" />
                  {perm}
                </span>
              ))
            ) : (
              <span className="text-xs text-zinc-400 italic p-2">Tidak ada permission aktif.</span>
            )}
          </div>

          <div className="flex items-start gap-2 rounded bg-zinc-50 border border-zinc-200 p-3 text-xs text-zinc-700 leading-relaxed">
            <Lock size={14} className="shrink-0 mt-0.5 text-zinc-400" />
            <span>
              Hak akses di atas diatur oleh Super Admin sekolah dan disinkronisasikan secara real-time demi keamanan data PKL.
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
