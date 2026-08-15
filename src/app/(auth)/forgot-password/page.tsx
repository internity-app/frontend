"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, ForgotPasswordInput } from "@/schemas";
import { api } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { MapPin, BookOpen, Calendar, FileCheck, Landmark, Mail, ArrowLeft } from "lucide-react";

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
  const [isLoading, setIsLoading] = useState(false);
  const isLoadingRef = useRef(false);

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

  const onSubmit = async (data: ForgotPasswordInput) => {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;
    setIsLoading(true);

    try {
      await api.post("/v1/auth/forgot-password", { email: data.email });

      triggerAlert(
        "Kode OTP Terkirim",
        "Kode verifikasi OTP 6-karakter telah dikirim ke email Anda. Silakan periksa folder inbox atau spam Anda.",
        "success",
        () => {
          closeAlert();
          router.push(`/reset-password?email=${encodeURIComponent(data.email)}`);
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
          : (respData.message || "Gagal mengirimkan tautan lupa kata sandi.");
        triggerAlert("Permintaan Gagal", errorText);
      } else {
        triggerAlert("Gagal Koneksi", "Tidak dapat terhubung se server. Periksa koneksi internet Anda.");
      }

      isLoadingRef.current = false;
      setIsLoading(false);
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

      <div className="my-auto z-10 flex w-full max-w-5xl min-h-145 grid-cols-1 overflow-hidden rounded-lg border border-border/80 bg-white shadow-2xl md:grid md:grid-cols-2 justify-center">
        <div className="relative hidden flex-col justify-between bg-navy p-16 text-white md:flex overflow-hidden">
          <div className="z-10 flex items-center gap-3">
            <Image src="/InternityLogoWhiteBG.svg" alt="Logo" width={40} height={40} className="h-10 w-auto rounded-md" />
            <span className="text-xl font-bold tracking-tight text-bg">Internity</span>
          </div>

          <div className="z-10 mt-16 max-w-sm space-y-5">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-bg">
              Restore Your Password.
            </h1>
            <p className="text-sm text-bg leading-relaxed">
              Kehilangan akses akun? Masukkan email terdaftar Anda dan kami akan mengirimkan tautan aman untuk menyetel ulang kata sandi Anda.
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
              Kembali ke Halaman Login
            </Button>

            <div>
              <h2 className="text-3xl font-bold text-navy tracking-tight">Lupa Kata Sandi</h2>
              <p className="text-sm text-text-muted mt-1.5">Atur ulang kata sandi melalui tautan verifikasi email</p>
            </div>

            <form onSubmit={(e) => handleSubmit(onSubmit)(e)} className="space-y-6">
              <Input
                label="Alamat Email Terdaftar"
                type="email"
                {...register("email")}
                error={errors.email?.message}
                placeholder="nama@domain.com"
                icon={<Mail size={16} />}
              />

              <Button
                type="submit"
                isLoading={isLoading}
                variant="solid"
                className="w-full py-3"
              >
                {isLoading ? "Mengirim Tautan..." : "Kirim Tautan Atur Ulang"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      <span className="text-sm text-text-muted select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
