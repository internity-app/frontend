"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  profileSettingsSchema,
  ProfileSettingsInput,
  changePasswordSchema,
  ChangePasswordInput,
} from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";

import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PageHeader from "@/components/ui/PageHeader";
import FileViewer from "@/components/ui/FileViewer";
import AlertModal from "@/components/ui/AlertModal";
import SignaturePad from "@/components/ui/SignaturePad";
import { useAlertModal } from "@/hooks";
import { getStorageUrl } from "@/lib/utils";
import { APP_CONFIG } from "@/config/appConfig";
import { UserProfile } from "@/types";
import { useMasterSignatureQuery } from "@/hooks/queries/global/settingsQueries";
import { useChangePasswordMutation } from "@/hooks/mutations/global/authMutations";
import { useUploadAvatarMutation, useUploadSignatureMutation, useDeleteSignatureMutation } from '@/hooks/mutations/global/settingsMutations';
import { useUpdateUserProfileMutation as useUpdateProfileMutation } from '@/hooks/mutations/global/settingsMutations';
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

export default function PengaturanPage() {
  const { user, refreshProfile } = useAuthStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    setValue: setProfileValue,
    formState: { errors: profileErrors },
  } = useForm<ProfileSettingsInput>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone_number: "",
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      password: "",
      password_confirmation: "",
    },
  });

  const { data: signatureUrl, isLoading: isFetchingSignature } = useMasterSignatureQuery();
  const updateProfileMutation = useUpdateProfileMutation();
  const changePasswordMutation = useChangePasswordMutation();
  const uploadAvatarMutation = useUploadAvatarMutation();
  const uploadSignatureMutation = useUploadSignatureMutation();
  const deleteSignatureMutation = useDeleteSignatureMutation();
  const [signatureBlob, setSignatureBlob] = React.useState<Blob | null>(null);

  useEffect(() => {
    if (user) {
      setProfileValue("full_name", user.full_name ?? "");
      setProfileValue("email", user.email ?? "");
      setProfileValue("phone_number", user.phone_number ?? "");
    }
  }, [user, setProfileValue]);

  const onProfileSubmit = async (data: ProfileSettingsInput) => {
    try {
      const payload: ProfileSettingsInput = {
        email: data.email,
        full_name: data.full_name,
        phone_number: data.phone_number || undefined,
      };

      await updateProfileMutation.mutateAsync(payload);
      await refreshProfile();
      showAlert({
        title: "Profil Berhasil Diperbarui",
        message: "Data kontak profil Anda berhasil disimpan.",
        variant: "success",
      });
    } catch {
      // Handled centrally
    }
  };

  const onPasswordSubmit = async (data: ChangePasswordInput) => {
    try {
      await changePasswordMutation.mutateAsync({
        current_password: data.current_password,
        password: data.password,
        password_confirmation: data.password_confirmation,
      });
      resetPasswordForm();
      showAlert({
        title: "Kata Sandi Berhasil Diubah",
        message: "Kata sandi Anda telah berhasil diperbarui. Sesi akun Anda telah diakhiri demi keamanan, silakan masuk kembali.",
        variant: "success",
        confirmText: "Ke Halaman Login",
        onConfirm: () => {
          useAuthStore.getState().clearAuth();
          window.location.href = "/login";
        },
      });
    } catch {
      // Handled centrally
    }
  };

  const handleUploadSignatureFile = async () => {
    if (!signatureBlob) return;
    try {
      const formData = new FormData();
      formData.append("signature_file", signatureBlob, "signature.png");
      await uploadSignatureMutation.mutateAsync(formData);
      await refreshProfile();
      setSignatureBlob(null);
    } catch {
    }
  };

  const handleDeleteSignature = () => {
    showAlert({
      title: "Hapus Tanda Tangan Master",
      message: "Apakah Anda yakin ingin menghapus tanda tangan master Anda?",
      variant: "danger",
      showCancel: true,
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        try {
          await deleteSignatureMutation.mutateAsync();
          await refreshProfile();
        } catch {
        } finally {
          closeAlert();
        }
      },
    });
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!(APP_CONFIG.allowedImageTypes as readonly string[]).includes(file.type)) {
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      return;
    }

    try {
      await uploadAvatarMutation.mutateAsync(file);
      await refreshProfile();
    } catch {
      // Handled centrally by Axios Interceptor & queryClient
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const firstRole = user?.roles?.[0];
  const roleName = typeof firstRole === "string" ? firstRole : firstRole?.name || "Peran Pengguna";

  const profileMeta: UserProfile = user?.profile || {};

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
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col items-center">
            <div className="w-full h-24 bg-navy-internity relative"></div>

            <div className="relative -mt-12 mb-4">
              <div
                onClick={handleAvatarClick}
                className="relative group h-24 w-24 rounded-full border-4 border-white bg-slate-50 flex items-center justify-center overflow-hidden cursor-pointer select-none shadow-md hover:border-slate-200 transition duration-200"
                title="Klik untuk mengubah foto profil"
              >
                {uploadAvatarMutation.isPending ? (
                  <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                    <RefreshCw size={24} className="text-slate-500 animate-spin" />
                  </div>
                ) : user?.avatar ? (
                  <Image
                    src={getStorageUrl(user.avatar)}
                    alt="Foto Profil"
                    width={100}
                    height={100}
                    unoptimized
                    className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                  />
                ) : (
                  <UserIcon size={36} strokeWidth={1.5} className="text-slate-500 transition duration-200 group-hover:scale-105" />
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
              <h2 className="text-lg font-bold text-navy-internity tracking-tight line-clamp-1">
                {user?.full_name || "Nama Pengguna"}
              </h2>
              <div className="flex items-center justify-center gap-1.5">
                <Badge variant="neutral">@{user?.username}</Badge>
              </div>
            </div>

            <div className="w-full px-6 py-4 border-t border-slate-200 bg-slate-50/50 space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                  <UserCheck size={14} className="text-slate-500" />
                  Role:
                </span>
                <span className="font-bold text-navy-internity uppercase tracking-wide text-xs bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                  {roleName}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                  <Mail size={14} className="text-slate-500" />
                  Email:
                </span>
                <span className="font-mono text-navy-internity truncate max-w-42.5" title={user?.email}>
                  {user?.email}
                </span>
              </div>
              {user?.phone_number && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                    <Phone size={14} className="text-slate-500" />
                    No. Telepon:
                  </span>
                  <span className="font-mono text-navy-internity">{user.phone_number}</span>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 w-full text-xs text-slate-500 flex items-start gap-2">
              <Shield size={16} className="text-slate-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Keamanan akun diatur standar industri. Hubungi admin sekolah jika memerlukan penyesuaian email atau nama lengkap.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center gap-2">
              <Settings size={18} className="text-navy-internity" />
              <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                Pengaturan Akun & Kontak
              </h3>
            </div>

            <form noValidate onSubmit={handleSubmitProfile(onProfileSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nama Lengkap"
                  disabled
                  id="full_name"
                  {...registerProfile("full_name")}
                  className="bg-slate-50 cursor-not-allowed opacity-80"
                />

                <Input
                  label="Nomor Telepon"
                  type="tel"
                  id="phone_number"
                  {...registerProfile("phone_number")}
                  error={profileErrors.phone_number?.message}
                  placeholder="Contoh: 0812xxxxxxxx"
                />

                <Input
                  label="Username"
                  disabled
                  id="username"
                  value={user?.username ?? ""}
                  className="bg-slate-50 cursor-not-allowed opacity-80 font-semibold"
                />

                <Input
                  label="Email"
                  disabled
                  id="email"
                  {...registerProfile("email")}
                  className="bg-slate-50 cursor-not-allowed opacity-80 font-mono"
                />
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-200">
                <Button
                  type="submit"
                  variant="teal-internity"
                  disabled={updateProfileMutation.isPending}
                  isLoading={updateProfileMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Profil
                </Button>
              </div>
            </form>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center gap-2">
              <Lock size={18} className="text-navy-internity" />
              <div>
                <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  Ganti Kata Sandi
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbarui kata sandi Anda secara berkala demi keamanan akun.
                </p>
              </div>
            </div>

            <form noValidate onSubmit={handleSubmitPassword(onPasswordSubmit)} className="space-y-4">
              <Input
                label="Kata Sandi Saat Ini"
                type="password"
                id="current_password"
                {...registerPassword("current_password")}
                error={passwordErrors.current_password?.message}
                placeholder="Masukkan kata sandi lama Anda"
                required
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Kata Sandi Baru"
                  type="password"
                  id="password"
                  {...registerPassword("password")}
                  error={passwordErrors.password?.message}
                  placeholder="Minimal 8 karakter"
                  required
                />

                <Input
                  label="Konfirmasi Kata Sandi Baru"
                  type="password"
                  id="password_confirmation"
                  {...registerPassword("password_confirmation")}
                  error={passwordErrors.password_confirmation?.message}
                  placeholder="Ulangi kata sandi baru"
                  required
                />
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-200">
                <Button
                  type="submit"
                  variant="teal-internity"
                  disabled={changePasswordMutation.isPending}
                  isLoading={changePasswordMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Perbarui Kata Sandi
                </Button>
              </div>
            </form>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center gap-2">
              <PenTool size={18} className="text-navy-internity" />
              <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                Tanda Tangan Digital
              </h3>
            </div>

            {isFetchingSignature ? (
              <div className="flex justify-center py-6">
                <RefreshCw size={24} className="text-slate-500 animate-spin" />
              </div>
            ) : signatureUrl ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-500">
                  Tanda tangan Anda telah didaftarkan di sistem. Tanda tangan ini akan ditempelkan pada dokumen persetujuan laporan mingguan siswa secara otomatis.
                </p>
                <div className="flex flex-col items-center justify-center p-6 border border-slate-200 rounded-lg bg-slate-50 space-y-3">
                  <FileViewer
                    fileUrl={getStorageUrl(signatureUrl)}
                    fileName="signature.png"
                    mimeType="image/png"
                    variant="button"
                    label="Preview Master Tanda Tangan"
                  />
                </div>
                <div className="flex justify-end pt-3 border-t border-slate-200">
                  <Button
                    type="button"
                    variant="danger"
                    onClick={handleDeleteSignature}
                    disabled={deleteSignatureMutation.isPending}
                    isLoading={deleteSignatureMutation.isPending}
                    className="flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={14} />
                    Hapus Tanda Tangan
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in duration-150">
                <p className="text-sm text-slate-500">
                  Gambarkan tanda tangan Anda di kotak berikut. Tanda tangan ini akan ditempelkan saat memberikan persetujuan jurnal mingguan siswa secara otomatis.
                </p>

                <div className="flex justify-center">
                  <SignaturePad 
                    width={400} 
                    height={200} 
                    onSave={(blob) => setSignatureBlob(blob)} 
                  />
                </div>

                {signatureBlob && (
                  <div className="mt-4 flex flex-col items-center gap-3">
                    <Button 
                      variant="teal-internity" 
                      onClick={handleUploadSignatureFile}
                      isLoading={uploadSignatureMutation.isPending}
                      className="gap-2 cursor-pointer shadow-sm"
                    >
                       <Save size={16} /> Simpan Tanda Tangan
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {Object.keys(profileMeta).length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm space-y-4">
              <div className="border-b border-slate-200 pb-3 flex items-center gap-2">
                <GraduationCap size={18} className="text-navy-internity" />
                <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  Informasi Akademik & PKL
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Boolean(profileMeta.nis) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">NIS (Nomor Induk Siswa)</span>
                    <span className="text-navy-internity font-bold font-mono text-sm block">{String(profileMeta.nis)}</span>
                  </div>
                )}

                {Boolean(profileMeta.nip) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">NIP (Nomor Induk Pegawai)</span>
                    <span className="text-navy-internity font-bold font-mono text-sm block">{String(profileMeta.nip)}</span>
                  </div>
                )}

                {Boolean(profileMeta.class_name) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Kelas Terdaftar</span>
                    <span className="text-navy-internity font-bold text-sm block">{String(profileMeta.class_name)}</span>
                  </div>
                )}

                {Boolean(profileMeta.major_name) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Jurusan / Keahlian</span>
                    <span className="text-navy-internity font-bold text-sm block">{String(profileMeta.major_name)}</span>
                  </div>
                )}

                {Boolean(profileMeta.company_name) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1 flex items-start gap-3 col-span-2">
                    <div className="rounded-md bg-slate-50 p-2 text-navy-internity shrink-0 border border-slate-200">
                      <Building size={20} />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Perusahaan Mitra PKL</span>
                      <span className="text-navy-internity font-bold text-sm block">{String(profileMeta.company_name)}</span>
                    </div>
                  </div>
                )}

                {Boolean(profileMeta.position) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1 flex items-start gap-3">
                    <div className="rounded-md bg-slate-50 p-2 text-navy-internity shrink-0 border border-slate-200">
                      <Briefcase size={20} />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Jabatan Kerja</span>
                      <span className="text-navy-internity font-bold text-sm block">{String(profileMeta.position)}</span>
                    </div>
                  </div>
                )}

                {Boolean(profileMeta.relationship) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Hubungan Wali Murid</span>
                    <span className="text-navy-internity font-bold text-sm block">{String(profileMeta.relationship)}</span>
                  </div>
                )}

                {Boolean(profileMeta.status) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-1 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Status PKL</span>
                      <span className="mt-1 block">
                        <Badge variant="success">{String(profileMeta.status)}</Badge>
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


