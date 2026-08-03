"use client";

import React, { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userSettingsProfileSchema, UserSettingsProfileInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PageHeader from "@/components/ui/PageHeader";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { toast } from "@/lib/toast";
import { getStorageUrl, getErrorMessage } from "@/lib/utils";
import { APP_CONFIG } from "@/config/appConfig";
import { systemService, userService } from "@/services";
import {
  User as UserIcon,
  Settings,
  Lock,
  Shield,
  Camera,
  RefreshCw,
  Save,
  Phone,
  Mail,
  UserCheck,
  Building,
  GraduationCap,
  Briefcase,
  Trash2,
  PenTool,
} from "lucide-react";
import SignaturePad from "@/components/ui/SignaturePad";

export default function PengaturanPage() {
  const { user, refreshProfile } = useAuth();
  const { setHeaderTitle } = useLayout();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUpdating, setIsUpdating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const isUpdatingRef = useRef(false);
  const isUploadingRef = useRef(false);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const [signatureData, setSignatureData] = useState<Record<string, unknown> | null>(null);
  const [isFetchingSignature, setIsFetchingSignature] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UserSettingsProfileInput>({
    resolver: zodResolver(userSettingsProfileSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone_number: "",
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const fetchSignature = async () => {
    try {
      setIsFetchingSignature(true);
      const res = await systemService.getSignature();
      const sig = res?.data !== undefined ? res.data : res;
      setSignatureData(
        sig && typeof sig === "object" && (sig as Record<string, unknown>).file_path
          ? (sig as Record<string, unknown>)
          : null
      );
    } catch (err) {
      console.error("Gagal mengambil tanda tangan:", err);
    } finally {
      setIsFetchingSignature(false);
    }
  };

  useEffect(() => {
    fetchSignature();
  }, []);

  const getFileUrl = (path: string) => {
    return getStorageUrl(path);
  };

  const handleSaveCanvasSignature = async (blob: Blob) => {
    if (isUpdating) return;
    setIsUpdating(true);
    try {
      const file = new File([blob], "signature_master.png", { type: "image/png" });
      const formData = new FormData();
      formData.append("signature_file", file);

      const res = await systemService.uploadSignature(formData);
      toast.success("Tanda tangan master digital berhasil dibuat.");
      const sig = res?.data !== undefined ? res.data : res;
      setSignatureData(
        sig && typeof sig === "object" && (sig as Record<string, unknown>).file_path
          ? (sig as Record<string, unknown>)
          : null
      );
      await refreshProfile();
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteSignature = () => {
    if (isUpdating) return;

    showAlert({
      title: "Hapus Tanda Tangan Master",
      message: "Apakah Anda yakin ingin menghapus tanda tangan master Anda?",
      variant: "warning",
      showCancel: true,
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        setIsUpdating(true);
        try {
          await systemService.deleteSignature();
          toast.success("Tanda tangan master berhasil dihapus.");
          setSignatureData(null);
          await refreshProfile();
        } catch (err: unknown) {
          console.error(err);
          toast.error(getErrorMessage(err));
        } finally {
          setIsUpdating(false);
        }
      },
    });
  };

  useEffect(() => {
    setHeaderTitle("Pengaturan Profil");
    if (user) {
      setValue("full_name", user.full_name ?? "");
      setValue("email", user.email ?? "");
      setValue("phone_number", user.phone_number ?? "");
    }
    return () => setHeaderTitle("");
  }, [user, setHeaderTitle, setValue]);

  const onSubmit = async (data: UserSettingsProfileInput) => {
    if (isUpdatingRef.current) return;

    isUpdatingRef.current = true;
    setIsUpdating(true);
    try {
      const payload: Record<string, unknown> = {
        phone_number: data.phone_number || null,
      };

      if (data.new_password) {
        payload.password = data.new_password;
        payload.password_confirmation = data.confirm_password;
      }

      await userService.updateProfile(payload);
      await refreshProfile();

      toast.success("Data profil Anda berhasil disimpan.");
      setValue("new_password", "");
      setValue("confirm_password", "");
    } catch (err: unknown) {
      console.error("Gagal mengupdate profil:", err);
      toast.error(getErrorMessage(err));
    } finally {
      isUpdatingRef.current = false;
      setIsUpdating(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isUploadingRef.current) return;
    const file = e.target.files?.[0];
    if (!file) return;

    if (!(APP_CONFIG.allowedImageTypes as readonly string[]).includes(file.type)) {
      toast.error("File harus berupa file gambar (JPG, PNG, atau WEBP).");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran foto profil maksimal adalah 2MB.");
      return;
    }

    isUploadingRef.current = true;
    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        if (user?.id) {
          await userService.updateUser(user.id, {
            avatar: base64Data,
          });
        }
        await refreshProfile();
        toast.success("Foto profil Anda berhasil diperbarui.");
        isUploadingRef.current = false;
        setIsUploading(false);
      };
      reader.onerror = () => {
        toast.error("Terjadi kesalahan saat membaca file gambar.");
        isUploadingRef.current = false;
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err: unknown) {
      console.error("Gagal mengunggah avatar:", err);
      toast.error(getErrorMessage(err));
      isUploadingRef.current = false;
      setIsUploading(false);
    }
  };

  const roleName =
    user?.roles && user.roles.length > 0
      ? typeof user.roles[0] === "string"
        ? user.roles[0]
        : (user.roles[0] as { name: string }).name
      : "Peran Pengguna";
  const profileMeta: Record<string, unknown> = (user?.profile as Record<string, unknown>) || {};

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
      />

      <PageHeader
        title="Pengaturan Profil"
        subtitle="Kelola data profil personal, kontak telepon, pas foto, serta master tanda tangan digital Anda."
        icon={Settings}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm flex flex-col items-center">
            <div className="w-full h-24 bg-linear-to-r from-zinc-800 to-zinc-950 relative"></div>

            <div className="relative -mt-12 mb-4">
              <div
                onClick={handleAvatarClick}
                className="relative group h-24 w-24 rounded-full border-4 border-white bg-zinc-50 flex items-center justify-center overflow-hidden cursor-pointer select-none shadow-md hover:border-zinc-300 transition duration-200"
                title="Klik untuk mengubah foto profil"
              >
                {isUploading ? (
                  <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                    <RefreshCw size={24} className="text-zinc-500 animate-spin" />
                  </div>
                ) : user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt="Foto Profil"
                    className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                  />
                ) : (
                  <UserIcon size={36} strokeWidth={1.5} className="text-zinc-400 transition duration-200 group-hover:scale-105" />
                )}

                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition duration-200 flex flex-col items-center justify-center text-white">
                  <Camera size={16} />
                  <span className="text-xs font-bold mt-1 uppercase tracking-wider">Ubah</span>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleAvatarUpload}
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-center px-6 pb-5 w-full">
              <h2 className="text-lg font-bold text-zinc-950 tracking-tight line-clamp-1">
                {user?.full_name || "Nama Pengguna"}
              </h2>
              <div className="flex items-center justify-center gap-1.5">
                <Badge variant="neutral">@{user?.username}</Badge>
              </div>
            </div>

            <div className="w-full px-6 py-4 border-t border-zinc-100 bg-zinc-50/50 space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
                  <UserCheck size={14} className="text-zinc-400" />
                  Role:
                </span>
                <span className="font-bold text-zinc-800 uppercase tracking-wide text-sm bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200/50">
                  {roleName}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
                  <Mail size={14} className="text-zinc-400" />
                  Email:
                </span>
                <span className="font-mono text-zinc-700 truncate max-w-42.5" title={user?.email}>
                  {user?.email}
                </span>
              </div>
              {user?.phone_number && (
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
                    <Phone size={14} className="text-zinc-400" />
                    No. Telepon:
                  </span>
                  <span className="font-mono text-zinc-700">{user.phone_number}</span>
                </div>
              )}
            </div>

            <div className="p-4 bg-zinc-100 border-t border-zinc-200 w-full text-sm text-zinc-500 flex items-start gap-2">
              <Shield size={16} className="text-zinc-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Keamanan akun diatur standar industri. Hubungi admin sekolah jika memerlukan penyesuaian email atau nama lengkap.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-zinc-100 pb-3 flex items-center gap-2">
              <Settings size={18} className="text-zinc-700" />
              <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                Pengaturan Akun & Kontak
              </h3>
            </div>

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nama Lengkap"
                  disabled
                  id="full_name"
                  {...register("full_name")}
                  className="bg-zinc-50 cursor-not-allowed opacity-80"
                />

                <Input
                  label="Nomor Telepon"
                  type="tel"
                  id="phone_number"
                  {...register("phone_number")}
                  error={errors.phone_number?.message}
                  placeholder="Contoh: 0812xxxxxxxx"
                />

                <Input
                  label="Username"
                  disabled
                  id="username"
                  value={user?.username ?? ""}
                  className="bg-zinc-50 cursor-not-allowed opacity-80 font-semibold"
                />

                <Input
                  label="Email"
                  disabled
                  id="email"
                  {...register("email")}
                  className="bg-zinc-50 cursor-not-allowed opacity-80 font-mono"
                />
              </div>

              <div className="border-t border-zinc-200 pt-5 space-y-4">
                <h4 className="text-sm font-bold text-zinc-950 flex items-center gap-1.5 uppercase tracking-wider">
                  <Lock size={14} className="text-zinc-500" />
                  Ganti Password Keamanan
                </h4>
                <p className="text-sm text-zinc-400">
                  Kosongkan isian di bawah ini jika Anda tidak ingin memperbarui password.
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Password Baru"
                    type="password"
                    id="new_password"
                    {...register("new_password")}
                    error={errors.new_password?.message}
                    placeholder="Minimal 6 karakter"
                  />

                  <Input
                    label="Konfirmasi Password Baru"
                    type="password"
                    id="confirm_password"
                    {...register("confirm_password")}
                    error={errors.confirm_password?.message}
                    placeholder="Ulangi password baru"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-zinc-200">
                <Button
                  type="submit"
                  variant="solid"
                  disabled={isUpdating}
                  isLoading={isUpdating}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-zinc-100 pb-3 flex items-center gap-2">
              <PenTool size={18} className="text-zinc-700" />
              <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                Tanda Tangan Master Digital
              </h3>
            </div>

            {isFetchingSignature ? (
              <div className="flex justify-center py-6">
                <RefreshCw size={24} className="text-zinc-400 animate-spin" />
              </div>
            ) : signatureData ? (
              <div className="space-y-4">
                <p className="text-sm text-zinc-500">
                  Tanda tangan master Anda telah didaftarkan di sistem. Tanda tangan ini akan ditempelkan pada dokumen persetujuan laporan mingguan siswa secara otomatis.
                </p>
                <div className="flex flex-col items-center justify-center p-6 border border-zinc-200 rounded-lg bg-zinc-50">
                  <div className="bg-white p-4 border border-zinc-200 rounded shadow-xs max-w-xs overflow-hidden">
                    <img
                      src={getFileUrl(signatureData.file_path as string)}
                      alt="Tanda Tangan Master"
                      className="max-h-36 object-contain"
                    />
                  </div>
                  <span className="text-xs text-zinc-400 font-mono mt-3 font-semibold">
                    {(signatureData.file_name as string) || "master_signature.png"}
                  </span>
                </div>
                <div className="flex justify-end pt-3 border-t border-zinc-100">
                  <Button
                    type="button"
                    onClick={handleDeleteSignature}
                    disabled={isUpdating}
                    className="bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:text-red-700 flex items-center gap-1.5 font-bold cursor-pointer transition py-2 px-4 rounded-md animate-in fade-in"
                  >
                    <Trash2 size={14} />
                    Hapus Tanda Tangan Master
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in duration-150">
                <p className="text-sm text-zinc-500">
                  Gambar tanda tangan master Anda langsung pada pad di bawah ini. Tanda tangan master akan digunakan saat memberikan persetujuan jurnal mingguan siswa secara otomatis.
                </p>

                <SignaturePad onSave={handleSaveCanvasSignature} isSaving={isUpdating} />
              </div>
            )}
          </div>

          {Object.keys(profileMeta).length > 0 && (
            <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm space-y-4">
              <div className="border-b border-zinc-100 pb-3 flex items-center gap-2">
                <GraduationCap size={18} className="text-zinc-700" />
                <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                  Informasi Akademik & PKL
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Boolean(profileMeta.nis) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1">
                    <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">NIS (Nomor Induk Siswa)</span>
                    <span className="text-zinc-950 font-bold font-mono text-sm md:text-base block">{String(profileMeta.nis)}</span>
                  </div>
                )}

                {Boolean(profileMeta.nip) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1">
                    <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">NIP (Nomor Induk Pegawai)</span>
                    <span className="text-zinc-950 font-bold font-mono text-sm md:text-base block">{String(profileMeta.nip)}</span>
                  </div>
                )}

                {Boolean(profileMeta.class_name) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1">
                    <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Kelas Terdaftar</span>
                    <span className="text-zinc-950 font-bold text-sm md:text-base block">{String(profileMeta.class_name)}</span>
                  </div>
                )}

                {Boolean(profileMeta.major_name) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1">
                    <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Jurusan / Keahlian</span>
                    <span className="text-zinc-950 font-bold text-sm md:text-base block">{String(profileMeta.major_name)}</span>
                  </div>
                )}

                {Boolean(profileMeta.company_name) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1 flex items-start gap-3 col-span-2">
                    <div className="rounded-md bg-zinc-100 p-2 text-zinc-700 shrink-0">
                      <Building size={20} />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Perusahaan Mitra PKL</span>
                      <span className="text-zinc-950 font-bold text-sm md:text-base block">{String(profileMeta.company_name)}</span>
                    </div>
                  </div>
                )}

                {Boolean(profileMeta.position) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1 flex items-start gap-3">
                    <div className="rounded-md bg-zinc-100 p-2 text-zinc-700 shrink-0">
                      <Briefcase size={20} />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Jabatan Kerja</span>
                      <span className="text-zinc-950 font-bold text-sm block">{String(profileMeta.position)}</span>
                    </div>
                  </div>
                )}

                {Boolean(profileMeta.relationship) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1">
                    <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Hubungan Wali Murid</span>
                    <span className="text-zinc-950 font-bold text-sm block">{String(profileMeta.relationship)}</span>
                  </div>
                )}

                {Boolean(profileMeta.status) && (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-1 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Status PKL</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-sm font-bold text-emerald-700 uppercase mt-1">
                        <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                        {String(profileMeta.status)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
