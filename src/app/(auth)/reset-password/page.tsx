"use client";

import React, { useState, useEffect, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, ResetPasswordInput } from "@/schemas";
import { api } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { MapPin, BookOpen, Calendar, FileCheck, Landmark, Lock, Mail, ArrowLeft, RefreshCw } from "lucide-react";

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

  const [isLoading, setIsLoading] = useState(false);
  const isLoadingRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: emailParam,
      token: tokenParam,
      password: "",
      password_confirmation: "",
    },
  });

  useEffect(() => {
    if (emailParam) {
      setValue("email", emailParam);
    }
    if (tokenParam) {
      setValue("token", tokenParam);
    }
  }, [emailParam, tokenParam, setValue]);

  const [alertConfig, setAlertConfig] = useState<AlertConfig>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {},
  });

  const triggerAlert = (title: string, message: string, type: "success" | "error" = "error", onConfirm?: () => void) => {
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

  const onSubmit = async (data: ResetPasswordInput) => {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;
    setIsLoading(true);

    try {
      await api.post("/v1/auth/forgot-password/reset", {
        token: data.token.trim(),
        email: data.email,
        password: data.password,
        password_confirmation: data.password_confirmation,
      });

      sessionStorage.setItem("alert_message_success", "Kata sandi akun Anda berhasil diset ulang! Silakan masuk menggunakan kata sandi baru Anda.");
      router.push("/login");
    } catch (error) {
      const err = error as ApiError;
      console.error("Reset password request failed:", err);

      if (err.response) {
        const respData = err.response.data;
        const validationErrors = respData.errors;
        const errorText = validationErrors
          ? Object.values(validationErrors).flat().join("\n")
          : (respData.message || "Gagal menyetel ulang kata sandi Anda. Kode OTP mungkin telah kedaluwarsa atau tidak valid.");
        triggerAlert("Penyetelan Ulang Gagal", errorText);
      } else {
        triggerAlert("Kesalahan Jaringan", "Tidak dapat terhubung ke server. Periksa jaringan Anda.");
      }

      isLoadingRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="my-auto z-10 flex w-full max-w-5xl min-h-145 grid-cols-1 overflow-hidden rounded-lg border border-border/80 bg-white shadow-2xl md:grid md:grid-cols-2 justify-center">
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onConfirm || closeAlert}
      />

      <div className="relative hidden flex-col justify-between bg-navy p-16 text-white md:flex overflow-hidden">
        <div className="z-10 flex items-center gap-3">
          <Image src="/InternityLogoWhiteBG.svg" alt="Logo" width={40} height={40} className="h-10 w-auto rounded-md" />
          <span className="text-xl font-bold tracking-tight text-bg">Internity</span>
        </div>

        <div className="z-10 mt-16 max-w-sm space-y-5">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-bg">
            Create a New Password.
          </h1>
          <p className="text-sm text-bg leading-relaxed">
            Pilih kata sandi yang kuat dan aman untuk melindungi hak akses dan data akun Anda di Portal Jurnal PKL.
          </p>
        </div>

        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-navy opacity-50"></div>
        <div className="absolute -bottom-12 -left-12 h-80 w-80 rounded-full border border-navy opacity-60"></div>
        <div className="absolute -bottom-48 -right-12 h-96 w-96 rounded-full border border-navy opacity-30"></div>
      </div>

      <div className="flex flex-col justify-center px-8 py-16 sm:px-16 md:py-20 bg-white">
        <div className="w-full max-w-sm mx-auto space-y-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/login")}
            className="flex items-center gap-2 -ml-3 text-text-muted hover:text-navy"
          >
            <ArrowLeft size={14} />
            Batal & Kembali ke Login
          </Button>

          <div>
            <h2 className="text-3xl font-bold text-navy tracking-tight">Kata Sandi Baru</h2>
            <p className="text-sm text-text-muted mt-1.5">Masukkan kata sandi baru untuk memulihkan akun Anda</p>
          </div>

          <form onSubmit={(e) => handleSubmit(onSubmit)(e)} className="space-y-4">
            <Input
              label="Alamat Email"
              type="email"
              {...register("email")}
              error={errors.email?.message}
              placeholder="email@sekolah.sch.id"
              disabled={!!emailParam}
              icon={<Mail size={16} />}
            />

            <Input
              label="Kode Verifikasi OTP (6 Karakter)"
              type="text"
              maxLength={6}
              {...register("token")}
              error={errors.token?.message}
              placeholder="Contoh: X8Y7Z2"
              className="font-mono uppercase tracking-widest"
              icon={<FileCheck size={16} />}
            />

            <Input
              label="Kata Sandi Baru"
              type="password"
              {...register("password")}
              error={errors.password?.message}
              placeholder="Minimal 6 karakter"
              icon={<Lock size={16} />}
            />

            <Input
              label="Konfirmasi Kata Sandi Baru"
              type="password"
              {...register("password_confirmation")}
              error={errors.password_confirmation?.message}
              placeholder="Ulangi kata sandi baru"
              icon={<Lock size={16} />}
            />

            <Button
              type="submit"
              isLoading={isLoading}
              variant="solid"
              className="w-full py-3 mt-4"
            >
              {isLoading ? "Mengubah Kata Sandi..." : "Ubah Kata Sandi Akun"}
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
      <div
        className="absolute inset-0 -z-30 opacity-[0.8]"
        style={{
          backgroundImage: "radial-gradient(#d4d4d8 1.5px, transparent 1.5px)",
          backgroundSize: "24px 24px",
        }}
      ></div>

      <div className="absolute -top-40 -left-40 -z-20 h-125 w-125 rounded-full bg-blue-300/40 blur-[100px]"></div>
      <div className="absolute -bottom-40 -right-40 -z-20 h-125 w-125 rounded-full bg-blue-400/20 blur-[100px]"></div>

      <div className="absolute top-16 left-12 -z-10 -rotate-12 text-border hidden md:block">
        <MapPin size={72} strokeWidth={1} />
      </div>
      <div className="absolute top-24 right-16 -z-10 rotate-12 text-border hidden md:block">
        <BookOpen size={80} strokeWidth={1} />
      </div>
      <div className="absolute bottom-28 left-20 -z-10 -rotate-6 text-border hidden md:block">
        <Calendar size={76} strokeWidth={1} />
      </div>
      <div className="absolute bottom-20 right-24 -z-10 rotate-45 text-border hidden md:block">
        <FileCheck size={84} strokeWidth={1} />
      </div>
      <div className="absolute top-[45%] left-24 -z-10 rotate-12 text-border hidden md:block">
        <Landmark size={68} strokeWidth={1} />
      </div>

      <Suspense
        fallback={
          <div className="my-auto z-10 flex w-full max-w-5xl min-h-145 items-center justify-center bg-white border border-border rounded-lg shadow-2xl">
            <RefreshCw size={28} className="text-text-muted animate-spin" />
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>

      <span className="text-sm text-text-muted select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
