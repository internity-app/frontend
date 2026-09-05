"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, LoginInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { Lock, User as UserIcon } from "lucide-react";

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

export default function LoginPage() {
  const { login, isAuthenticated, isLoading: authLoading } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      login: "",
      password: "",
      remember_me: false,
    },
  });

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      window.location.assign("/dashboard");
    }
  }, [authLoading, isAuthenticated]);

  const [isLoading, setIsLoading] = useState(false);

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState<"success" | "error" | "info" | "warning">("error");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const logoutMessage = sessionStorage.getItem("logout_message");
      if (logoutMessage) {
        window.dispatchEvent(
          new CustomEvent("api-toast", {
            detail: {
              title: "Berhasil Keluar",
              message: logoutMessage,
              type: "success",
              id: Math.random().toString(),
            },
          })
        );
        sessionStorage.removeItem("logout_message");
      }

      const successMsg = sessionStorage.getItem("alert_message_success");
      if (successMsg) {
        (async () => {
          setAlertTitle("Berhasil");
          setAlertMessage(successMsg);
          setAlertType("success");
          setAlertOpen(true);
        })();
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const triggerAlert = (
    title: string,
    message: string,
    type: "success" | "error" | "info" | "warning" = "error"
  ) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertType(type);
    setAlertOpen(true);
  };

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);

    try {
      await login(data.login, data.password, data.remember_me);

      const searchParams = new URLSearchParams(window.location.search);
      const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
      window.location.assign(callbackUrl);
    } catch (error) {
      const err = error as ApiError;
      console.error("Login failed:", err);

      if (!err.response) {
        triggerAlert("Kesalahan Jaringan", "Tidak dapat terhubung ke server backend. Pastikan server aktif.", "error");
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="relative z-0 flex min-h-screen flex-col items-center justify-between bg-bg px-4 py-12 font-sans overflow-hidden">
      <AlertModal
        isOpen={alertOpen}
        onClose={() => setAlertOpen(false)}
        title={alertTitle}
        message={alertMessage}
        type={alertType}
      />

      <div className="absolute inset-0 -z-30 bg-bg"></div>

      <div className="my-auto z-10 flex w-full max-w-4xl min-h-135 grid-cols-1 overflow-hidden rounded-sm border border-border bg-white shadow-lg md:grid md:grid-cols-2 justify-center">
        <div className="relative hidden flex-col justify-between bg-navy p-12 text-white md:flex overflow-hidden">
          <div className="z-10 flex items-center gap-3">
            <Image src="/InternityLogoWhiteBG.svg" alt="Logo" width={36} height={36} className="h-9 w-auto rounded-xs" priority />
            <span className="text-xl font-bold tracking-tight text-white">Internity</span>
          </div>

          <div className="z-10 max-w-sm space-y-4">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
              Selamat Datang Kembali
            </h1>
            <p className="text-xs text-white/80 leading-relaxed">
              Digitalisasi jurnal harian, absensi geofencing, dan rekap penilaian PKL dalam satu genggaman terintegrasi.
            </p>
          </div>

          <div className="z-10 text-xs text-white/60">
            Sistem Informasi & Digitalisasi Jurnal PKL Terintegrasi
          </div>
        </div>

        <div className="flex flex-col justify-center px-8 py-12 sm:px-12 md:py-16 bg-white">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-navy tracking-tight">Masuk ke Akun</h2>
              <p className="text-xs text-text-muted mt-1">Masuk untuk melanjutkan ke portal PKL</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Email atau Username"
                type="text"
                {...register("login")}
                error={errors.login?.message}
                placeholder="Masukkan email, username, atau NIP/NIS"
                icon={<UserIcon size={16} />}
              />

              <Input
                label="Kata Sandi"
                type="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Masukkan kata sandi Anda"
                icon={<Lock size={16} />}
              />

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    type="checkbox"
                    {...register("remember_me")}
                    className="h-4 w-4 rounded border-border text-navy focus:ring-navy cursor-pointer"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-xs text-text-muted cursor-pointer select-none">
                    Ingat saya selama 30 hari
                  </label>
                </div>
                <Link href="/forgot-password" className="text-xs font-bold text-navy hover:underline">
                  Lupa kata sandi?
                </Link>
              </div>

              <Button
                type="submit"
                isLoading={isLoading}
                variant="solid"
                className="w-full py-2.5 rounded-sm"
              >
                {isLoading ? "Menghubungkan..." : "Masuk"}
              </Button>
            </form>

            <div className="text-center text-xs text-text-muted pt-2 border-t border-border">
              Belum memiliki akun?{" "}
              <a href="#" className="font-semibold text-primary hover:underline">
                Hubungi Hubin Sekolah
              </a>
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
