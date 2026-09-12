"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, ForgotPasswordInput } from "@/schemas";
import { useForgotPasswordMutation } from "@/hooks/mutations/useAuthMutations";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { Mail, ArrowLeft, KeyRound } from "lucide-react";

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

export default function ForgotPasswordPage() {
  const router = useRouter();
  const forgotPasswordMutation = useForgotPasswordMutation();
  const isLoading = forgotPasswordMutation.isPending;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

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

  const onSubmit = async (data: ForgotPasswordInput) => {
    if (isLoading) return;

    try {
      await forgotPasswordMutation.mutateAsync({ email: data.email.trim() });

      triggerAlert(
        "Kode OTP Terkirim",
        "Kode verifikasi 6-karakter telah berhasil dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam Anda.",
        "success",
        () => {
          closeAlert();
          router.push(`/reset-password?email=${encodeURIComponent(data.email.trim())}`);
        }
      );
    } catch (error) {
      const err = error as ApiError;
      console.error("Forgot password request failed:", err);

      if (err.response) {
        const respData = err.response.data;
        const validationErrors = respData.errors;
        const errorText = validationErrors
          ? Object.values(validationErrors).flat().join("\n")
          : (respData.message || "Email tidak ditemukan atau terjadi kendala pada server.");
        triggerAlert("Permintaan Gagal", errorText);
      } else {
        triggerAlert("Gagal Koneksi", "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
      }
    }
  };

  return (
    <div className="relative z-0 flex min-h-screen flex-col items-center justify-between bg-bg px-4 py-12 font-sans overflow-hidden">
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onConfirm || closeAlert}
      />

      <div className="absolute inset-0 -z-30 bg-bg"></div>

      <div className="my-auto z-10 flex w-full max-w-4xl min-h-135 grid-cols-1 overflow-hidden rounded-sm border border-border bg-white shadow-lg md:grid md:grid-cols-2 justify-center">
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
              <KeyRound size={24} />
            </div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
              Pemulihan Akses Akun
            </h1>
            <p className="text-xs text-white/80 leading-relaxed">
              Kehilangan akses akun? Masukkan email terdaftar Anda untuk menerima kode verifikasi OTP pemulihan kata sandi baru.
            </p>
          </div>

          <div className="z-10 text-xs text-white/60">
            Sistem Informasi & Digitalisasi Jurnal PKL Terintegrasi
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center px-8 py-12 sm:px-12 md:py-16 bg-white">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/login")}
              className="flex items-center gap-2 -ml-2 text-text-muted hover:text-navy rounded-sm"
            >
              <ArrowLeft size={14} />
              Kembali ke Halaman Login
            </Button>

            <div>
              <h2 className="text-2xl font-bold text-navy tracking-tight">Lupa Kata Sandi</h2>
              <p className="text-xs text-text-muted mt-1">
                Masukkan alamat email yang terdaftar pada akun Anda
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <Input
                label="Alamat Email Terdaftar"
                type="email"
                {...register("email")}
                error={errors.email?.message}
                placeholder="nama@sekolah.sch.id"
                icon={<Mail size={16} />}
              />

              <Button
                type="submit"
                isLoading={isLoading}
                variant="solid"
                className="w-full py-2.5 rounded-sm"
              >
                {isLoading ? "Mengirim Kode..." : "Kirim Kode Verifikasi"}
              </Button>
            </form>

            <div className="pt-2 text-center text-xs text-text-muted border-t border-border">
              Ingat kata sandi Anda?{" "}
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                Masuk sekarang
              </button>
            </div>
          </div>
        </div>
      </div>

      <span className="text-xs text-text-muted select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
