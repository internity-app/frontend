"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, ResetPasswordInput } from "@/schemas";
import { useResetPasswordMutation, useForgotPasswordMutation } from "@/hooks/mutations/useAuthMutations";
import { toast } from "@/lib/toast";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { Lock, Mail, ArrowLeft, RefreshCw, KeyRound, CheckCircle2 } from "lucide-react";

interface ApiError {
  message?: string;
  response?: {
    status: number;
    data: {
      errors?: Record<string, string[]>;
      message?: string;
    };
  };
}

interface AlertConfig {
  isOpen: boolean;
  title: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
  onConfirm?: () => void;
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailParam = searchParams.get("email") ?? "";
  const tokenParam = searchParams.get("token") ?? "";

  const resetPasswordMutation = useResetPasswordMutation();
  const forgotPasswordMutation = useForgotPasswordMutation();
  const isLoading = resetPasswordMutation.isPending;
  const isResending = forgotPasswordMutation.isPending;
  const [resendCooldown, setResendCooldown] = useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: emailParam,
      token: tokenParam.toUpperCase(),
      password: "",
      password_confirmation: "",
    },
  });

  useEffect(() => {
    if (emailParam) {
      setValue("email", emailParam);
    }
    if (tokenParam) {
      setValue("token", tokenParam.toUpperCase());
    }
  }, [emailParam, tokenParam, setValue]);

  // Resend cooldown countdown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const [alertConfig, setAlertConfig] = useState<AlertConfig>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {},
  });

  const triggerAlert = (
    title: string,
    message: string,
    type: "success" | "error" = "error",
    onConfirm?: () => void
  ) => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: onConfirm || closeAlert,
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  const handleResendOtp = async () => {
    const email = getValues("email");
    if (!email) {
      toast.warning("Masukkan alamat email terlebih dahulu untuk mengirim ulang OTP.", "Email Kosong");
      return;
    }
    if (resendCooldown > 0 || isResending) return;

    try {
      await forgotPasswordMutation.mutateAsync({ email: email.trim() });
      toast.success("Kode verifikasi OTP baru telah dikirimkan ke email Anda.", "Kode Terkirim");
      setResendCooldown(60);
    } catch (error) {
      const err = error as ApiError;
      const errorMsg =
        err.response?.data?.message ||
        "Gagal mengirim ulang kode verifikasi OTP. Pastikan email valid.";
      toast.error(errorMsg, "Gagal Mengirim");
    }
  };

  const onSubmit = async (data: ResetPasswordInput) => {
    if (isLoading) return;

    try {
      await resetPasswordMutation.mutateAsync({
        token: data.token.trim().toUpperCase(),
        email: data.email.trim(),
        password: data.password,
        password_confirmation: data.password_confirmation,
      });

      sessionStorage.setItem(
        "alert_message_success",
        "Kata sandi akun Anda berhasil diperbarui! Silakan masuk dengan kata sandi baru Anda."
      );
      router.push("/login");
    } catch (error) {
      const err = error as ApiError;
      console.error("Reset password request failed:", err);

      if (err.response) {
        const respData = err.response.data;
        const validationErrors = respData.errors;
        const errorText = validationErrors
          ? Object.values(validationErrors).flat().join("\n")
          : (respData.message || "Gagal menyetel ulang kata sandi. Kode OTP mungkin salah atau telah kedaluwarsa.");
        triggerAlert("Penyetelan Ulang Gagal", errorText);
      } else {
        triggerAlert("Kesalahan Jaringan", "Tidak dapat terhubung ke server. Periksa jaringan internet Anda.");
      }
    }
  };

  return (
    <div className="my-auto z-10 flex w-full max-w-4xl min-h-135 grid-cols-1 overflow-hidden rounded-sm border border-border bg-white shadow-lg md:grid md:grid-cols-2 justify-center">
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onConfirm || closeAlert}
      />

      {/* Left Branding Panel */}
      <div className="relative hidden flex-col justify-between bg-navy p-12 text-white md:flex overflow-hidden">
        <div className="z-10 flex items-center gap-3">
          <Image
            src="/InternityLogoWhiteBG.svg"
            alt="Logo"
            width={36}
            height={36}
            className="h-9 w-auto rounded-xs"
            priority
          />
          <span className="text-xl font-bold tracking-tight text-white">Internity</span>
        </div>

        <div className="z-10 max-w-sm space-y-4">
          <div className="inline-flex p-2.5 bg-white/10 rounded-xs text-teal">
            <Lock size={24} />
          </div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
            Setel Kata Sandi Baru
          </h1>
          <p className="text-xs text-white/80 leading-relaxed">
            Buat kata sandi baru yang kuat (minimal 8 karakter) untuk mengamankan akun Portal Jurnal PKL Anda.
          </p>
        </div>

        <div className="z-10 text-xs text-white/60">
          Sistem Informasi & Digitalisasi Jurnal PKL Terintegrasi
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-8 py-10 sm:px-12 md:py-12 bg-white">
        <div className="w-full max-w-sm mx-auto space-y-5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/login")}
            className="flex items-center gap-2 -ml-2 text-text-muted hover:text-navy rounded-sm"
          >
            <ArrowLeft size={14} />
            Batal & Kembali ke Login
          </Button>

          <div>
            <h2 className="text-2xl font-bold text-navy tracking-tight">Atur Kata Sandi Baru</h2>
            <p className="text-xs text-text-muted mt-1">
              Masukkan kode verifikasi OTP yang diterima melalui email
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <Input
              label="Alamat Email"
              type="email"
              {...register("email")}
              error={errors.email?.message}
              placeholder="nama@sekolah.sch.id"
              disabled={!!emailParam}
              icon={<Mail size={16} />}
            />

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-navy">
                  Kode Verifikasi OTP (6 Karakter)
                </label>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || isResending}
                  className="text-[11px] font-semibold text-primary hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                >
                  {isResending ? (
                    "Mengirim..."
                  ) : resendCooldown > 0 ? (
                    `Kirim ulang (${resendCooldown}s)`
                  ) : (
                    "Kirim ulang kode"
                  )}
                </button>
              </div>
              <Input
                type="text"
                maxLength={6}
                {...register("token", {
                  onChange: (e) => {
                    setValue("token", e.target.value.toUpperCase());
                  },
                })}
                error={errors.token?.message}
                placeholder="Contoh: ABC123"
                className="font-mono uppercase tracking-widest text-center text-sm font-bold"
                icon={<KeyRound size={16} />}
              />
            </div>

            <Input
              label="Kata Sandi Baru"
              type="password"
              {...register("password")}
              error={errors.password?.message}
              placeholder="Minimal 8 karakter"
              icon={<Lock size={16} />}
            />

            <Input
              label="Konfirmasi Kata Sandi Baru"
              type="password"
              {...register("password_confirmation")}
              error={errors.password_confirmation?.message}
              placeholder="Ulangi kata sandi baru"
              icon={<CheckCircle2 size={16} />}
            />

            <Button
              type="submit"
              isLoading={isLoading}
              variant="solid"
              className="w-full py-2.5 mt-2 rounded-sm"
            >
              {isLoading ? "Menyimpan Sandi..." : "Simpan Kata Sandi Baru"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="relative z-0 flex min-h-screen flex-col items-center justify-between bg-bg px-4 py-12 font-sans overflow-hidden">
      <div className="absolute inset-0 -z-30 bg-bg"></div>

      <Suspense
        fallback={
          <div className="my-auto z-10 flex w-full max-w-4xl min-h-135 items-center justify-center bg-white border border-border rounded-sm shadow-lg">
            <RefreshCw size={24} className="text-text-muted animate-spin" />
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>

      <span className="text-xs text-text-muted select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
