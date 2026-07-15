"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { 
  User as UserIcon, 
  Settings, 
  Key,
  BadgeCheck,
  Lock,
  Shield,
  Camera,
  RefreshCw,
  Save,
  CheckCircle2
} from "lucide-react";

export default function PengaturanPage() {
  const { user, refreshProfile } = useAuth();
  const { setHeaderTitle } = useLayout();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States untuk input data profile
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Status loading & upload
  const [isUpdating, setIsUpdating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  // Judul halaman
  useEffect(() => {
    setHeaderTitle("Pengaturan Sistem");
    if (user) {
      setFullName(user.full_name || "");
      setPhone(user.phone_number || "");
    }
    return () => setHeaderTitle("");
  }, [user, setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Handler simpan profil mandiri
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password && password.length < 8) {
      showToast("Kata Sandi Lemah", "Kata sandi baru minimal harus terdiri dari 8 karakter.", "error");
      return;
    }

    if (password && password !== confirmPassword) {
      showToast("Konfirmasi Salah", "Kata sandi baru dan konfirmasi kata sandi tidak cocok.", "error");
      return;
    }

    setIsUpdating(true);
    try {
      const payload: any = {
        full_name: fullName,
        phone_number: phone || null,
      };

      if (password) {
        payload.password = password;
      }

      await api.put("/user", payload);
      await refreshProfile();
      
      showToast("Profil Diperbarui", "Data informasi pribadi Anda berhasil disimpan.", "success");
      setPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      console.error("Gagal mengupdate profil:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Gagal mengupdate profil.");
      showToast("Simpan Gagal", errorText, "error");
    } finally {
      setIsUpdating(false);
    }
  };

  // Trigger klik file input tersembunyi
  const handleAvatarClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handler unggah foto profil (avatar)
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    // Validasi tipe file & ukuran (max 2MB)
    if (!file.type.startsWith("image/")) {
      showToast("Berkas Tidak Valid", "Silakan pilih file gambar (JPG/PNG/WEBP).", "error");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Berkas Terlalu Besar", "Ukuran foto maksimal adalah 2MB.", "error");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);

      await api.post("/user/avatar", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      await refreshProfile();
      showToast("Foto Profil Diunggah", "Foto profil Anda berhasil diperbarui.", "success");
    } catch (err: any) {
      console.error("Gagal mengunggah foto profil:", err);
      const errorMsg = err.response?.data?.message || "Gagal mengunggah gambar.";
      showToast("Upload Gagal", errorMsg, "error");
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = ""; // Reset input file
    }
  };

  const roleName = user?.roles && user.roles.length > 0 ? user.roles[0].name : "Peran Pengguna";
  const profileMeta = user?.profile || {};

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

      {/* Card Info User & Avatar Upload */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row items-center gap-5">
        
        {/* Avatar Uploader Wrapper */}
        <div 
          onClick={handleAvatarClick}
          className="relative group h-20 w-20 shrink-0 rounded-full border border-zinc-200 bg-zinc-50 flex items-center justify-center overflow-hidden cursor-pointer select-none"
          title="Ubah Foto Profil"
        >
          {isUploading ? (
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          ) : user?.avatar ? (
            <img 
              src={user.avatar} 
              alt="Foto Profil" 
              className="h-full w-full object-cover transition group-hover:blur-[2px]" 
            />
          ) : (
            <UserIcon size={36} strokeWidth={1.5} className="text-zinc-400 group-hover:scale-105 transition" />
          )}

          {/* Edit Badge Overlay */}
          <div className="absolute inset-0 z-10 bg-zinc-950/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
            <Camera size={18} />
          </div>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleAvatarChange} 
            className="hidden" 
            accept="image/jpeg,image/png,image/webp" 
          />
        </div>

        <div className="text-center sm:text-left space-y-1.5 flex-1">
          <h2 className="text-lg md:text-xl font-bold text-zinc-950 tracking-tight flex flex-col sm:flex-row sm:items-center justify-center sm:justify-start gap-2">
            {user?.full_name || "Nama Pengguna"}
            <span className="text-xs text-zinc-800 font-normal">(@{user?.username})</span>
          </h2>
          <p className="text-xs md:text-sm text-zinc-500 font-medium font-mono select-all">
            {user?.email}
          </p>
          <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 pt-1">
            <span className="inline-flex items-center gap-1 rounded bg-zinc-950 px-2.5 py-1 text-[10px] md:text-xs font-bold text-white uppercase tracking-wider shadow-sm">
              <Shield size={10} />
              {roleName}
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2.5 py-1 text-[10px] md:text-xs font-bold text-zinc-700">
              ID: #{user?.id || "0"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        
        {/* Form Edit Profil Mandiri */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-7 space-y-6">
          <h3 className="text-sm md:text-base font-bold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
            <Settings size={16} className="text-zinc-700" />
            Pengaturan Informasi Profil
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              
              <Input
                label="Nama Lengkap"
                required
                id="full_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama lengkap Anda"
              />

              <Input
                label="Nomor Telepon"
                type="tel"
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Nomor telepon aktif"
              />

              <Input
                label="Username (Hanya Baca)"
                disabled
                id="username"
                value={user?.username || ""}
                className="bg-zinc-100 cursor-not-allowed opacity-80 font-semibold"
              />

              <Input
                label="Alamat Email (Hanya Baca)"
                disabled
                id="email"
                value={user?.email || ""}
                className="bg-zinc-100 cursor-not-allowed opacity-80 font-mono"
              />
              
            </div>

            <div className="border-t border-zinc-200 pt-4 space-y-4">
              <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Ganti Kata Sandi (Kosongkan jika tidak diubah)
              </h4>
              
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Kata Sandi Baru"
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                />

                <Input
                  label="Konfirmasi Kata Sandi"
                  type="password"
                  id="confirm_password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-zinc-200">
              <Button
                type="submit"
                variant="solid"
                disabled={isUpdating}
                isLoading={isUpdating}
                className="flex items-center gap-1.5"
              >
                <Save size={14} />
                Simpan Perubahan
              </Button>
            </div>
          </form>

          {/* Relational Profiles Metadata Section (NIS, NIP, Class, Major, dll.) */}
          {Object.keys(profileMeta).length > 0 && (
            <div className="border-t border-zinc-200 pt-5 space-y-4">
              <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Informasi Relasi Identitas Akademik / Kerja ({profileMeta.type || "Umum"})
              </h4>
              
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 bg-zinc-50 border border-zinc-200 rounded-lg p-4 text-xs md:text-sm">
                
                {profileMeta.nis && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">NIS (Nomor Induk Siswa)</span>
                    <span className="block text-zinc-950 font-bold font-mono mt-0.5">{profileMeta.nis}</span>
                  </div>
                )}

                {profileMeta.nip && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">NIP (Nomor Induk Pegawai)</span>
                    <span className="block text-zinc-950 font-bold font-mono mt-0.5">{profileMeta.nip}</span>
                  </div>
                )}

                {profileMeta.class && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Kelas</span>
                    <span className="block text-zinc-950 font-bold mt-0.5">{profileMeta.class}</span>
                  </div>
                )}

                {profileMeta.major && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Jurusan (Kompetensi Keahlian)</span>
                    <span className="block text-zinc-950 font-bold mt-0.5">{profileMeta.major}</span>
                  </div>
                )}

                {profileMeta.company && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Perusahaan Mitra</span>
                    <span className="block text-zinc-950 font-bold mt-0.5">{profileMeta.company}</span>
                  </div>
                )}

                {profileMeta.position && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Jabatan Kerja</span>
                    <span className="block text-zinc-950 font-bold mt-0.5">{profileMeta.position}</span>
                  </div>
                )}

                {profileMeta.relationship && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Hubungan Wali</span>
                    <span className="block text-zinc-950 font-bold mt-0.5">{profileMeta.relationship}</span>
                  </div>
                )}

                {profileMeta.status && (
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Status Siswa</span>
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 uppercase mt-0.5">
                      {profileMeta.status}
                    </span>
                  </div>
                )}

              </div>
            </div>
          )}
        </div>
 
        {/* Hak Akses Aktif (RBAC) */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-5 space-y-4 h-fit">
          <h3 className="text-sm md:text-base font-bold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
            <Key size={16} className="text-zinc-500" />
            Hak Akses Aktif (RBAC)
          </h3>

          <p className="text-xs md:text-sm text-zinc-600 font-medium leading-normal">
            Daftar kode otorisasi <b>permissions</b> yang disematkan pada peran Anda untuk mengakses menu dashboard.
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1 overflow-y-auto max-h-[220px] p-1 border border-zinc-100 rounded-md bg-zinc-50/50">
            {user?.permissions && user.permissions.length > 0 ? (
              user.permissions.map((perm) => (
                <span 
                  key={perm}
                  className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200 px-2.5 py-1 text-xs md:text-sm font-mono font-bold text-zinc-700 select-all"
                >
                  <BadgeCheck size={12} className="text-zinc-500" />
                  {perm}
                </span>
              ))
            ) : (
              <span className="text-xs md:text-sm text-zinc-400 italic p-2">Tidak ada permission aktif.</span>
            )}
          </div>

          <div className="flex items-start gap-2 rounded bg-zinc-50 border border-zinc-200 p-3 text-xs md:text-sm text-zinc-700 leading-relaxed">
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
