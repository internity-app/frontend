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
    <div className="relative flex min-h-screen items-center justify-center bg-[#E7EDFA] font-sans p-4 sm:p-8">
      <AlertModal
        isOpen={alertOpen}
        onClose={() => setAlertOpen(false)}
        title={alertTitle}
        message={alertMessage}
        type={alertType}
      />

      <div className="flex w-full max-w-5xl min-h-160 flex-col md:flex-row rounded-4xl bg-white p-6 overflow-hidden">

        {/* LEFT SIDE (Hero / Mascot) */}
        <div className="relative hidden w-1/2 flex-col rounded-4xl bg-linear-to-br from-navy-internity via-navy-internity to-teal-internity p-12 md:flex overflow-hidden">
          {/* Decorative Circle */}
          <div className="absolute -bottom-10 -right-10 w-97 h-97 rounded-tl-full bg-teal-internity opacity-40 mix-blend-screen" />

          {/* Stars */}
          <svg className="absolute top-1/2 -mt-4 left-20 w-18 h-18 text-teal-internity" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
          </svg>
          <svg className="absolute top-2/3 left-15 w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
          </svg>
          <svg className="absolute top-[48%] left-50 w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
          </svg>

          <div className="z-10 mt-16 max-w-sm space-y-5">
            <h1 className="text-4xl font-semibold leading-tight tracking-wide text-white">
              Selamat Datang Kembali
            </h1>
            <p className="text-sm font-light text-white/80 leading-relaxed pr-6">
              Digitalisasi jurnal harian, absensi geofencing, dan rekap penilaian PKL dalam satu genggaman terintegrasi.
            </p>
          </div>

          {/* Mascot Image (Placeholder) */}
          <div className="absolute -bottom-4 -right-15 z-10 w-110 h-110">
            <Image src="/ava-internity.png" alt="Robot Mascot" fill className="object-contain object-bottom" priority sizes="(max-width: 768px) 0vw, 50vw" />
          </div>
        </div>

        {/* RIGHT SIDE (Login Form) */}
        <div className="flex w-full md:w-1/2 flex-col items-center justify-center p-6 sm:p-12 relative">

          {/* Logo */}
          <div className="md:absolute md:top-10 flex items-center justify-center gap-2 mb-6 md:mb-0">
            <Image src="/InternityLogoTransparant.svg" alt="Internity Logo" width={36} height={36} className="object-contain" priority />
            <span className="text-xl font-bold text-navy-internity">Internity</span>
          </div>

          <div className="w-full max-w-sm text-center md:mt-12 mb-8">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-internity tracking-tight">Login</h2>
            <p className="text-sm text-gray-400 mt-2">Sign to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-4">
            <Input
              type="text"
              {...register("login")}
              error={errors.login?.message}
              placeholder="Email Address"
              className="rounded-full! px-5! h-14! text-sm border-gray-200 bg-white placeholder:text-gray-400 focus:border-navy-internity focus:ring-navy-internity/10"
            />

            <Input
              type="password"
              {...register("password")}
              error={errors.password?.message}
              placeholder="Password"
              className="rounded-full! pl-5! pr-12! h-14 text-sm border-gray-200 bg-white placeholder:text-gray-400 focus:border-navy-internity focus:ring-navy-internity/10"
            />

            <div className="flex items-center pl-2">
              <input
                type="checkbox"
                id="remember_me"
                {...register("remember_me")}
                className="h-4 w-4 rounded border-gray-300 text-navy-internity focus:ring-navy-internity cursor-pointer"
              />
              <label htmlFor="remember_me" className="ml-2 block text-sm text-gray-600 cursor-pointer select-none">
                Remember me
              </label>
            </div>

            <Button
              type="submit"
              variant="navy-internity"
              isLoading={isLoading}
              className="mt-6 w-full rounded-full! py-3.5 h-14 text-sm font-semibold border-0"
            >
              {isLoading ? "Menghubungkan..." : "Log in"}
            </Button>
          </form>

          <Link href="/forgot-password" className="mt-8 text-sm text-gray-400 hover:text-navy-internity transition-colors font-medium">
            Forgot your password?
          </Link>

        </div>
      </div>
    </div>
  );
}
