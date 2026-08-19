"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();

  // React Hook Form + Zod Integration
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

  // Auto-redirect jika sudah login
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [authLoading, isAuthenticated, router]);

  const [isLoading, setIsLoading] = useState(false);

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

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
          setAlertOpen(true);
        })();
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const triggerAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertOpen(true);
  };

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);

    try {
      await login(data.login, data.password, data.remember_me);

      const searchParams = new URLSearchParams(window.location.search);
      const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
      router.push(callbackUrl);
    } catch (error) {
      const err = error as ApiError;
      console.error("Login failed:", err);

      if (err.message === "ROLE_RESTRICTED") {
        triggerAlert(
          "Akses Ditolak",
          "Siswa dan Orang Tua hanya diperbolehkan masuk melalui Aplikasi Mobile."
        );
      } else if (!err.response) {
        triggerAlert("Kesalahan Jaringan", "Tidak dapat terhubung ke server backend. Pastikan server aktif.");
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
        type="error"
      />

      {/* Modern Gradient Background */}
      <div className="absolute inset-0 -z-30 bg-gradient-to-br from-zinc-50 via-white to-teal-50"></div>
      
      {/* Animated Glows */}
      <div className="absolute top-[-20%] right-[-10%] -z-20 h-[600px] w-[600px] rounded-full bg-teal/10 blur-[120px] animate-pulse" style={{ animationDuration: '8s' }}></div>
      <div className="absolute bottom-[-20%] left-[-10%] -z-20 h-[700px] w-[700px] rounded-full bg-primary/10 blur-[150px] animate-pulse" style={{ animationDuration: '12s' }}></div>
      <div className="absolute top-[30%] left-[40%] -z-20 h-[500px] w-[500px] rounded-full bg-blue-400/5 blur-[100px] animate-pulse" style={{ animationDuration: '10s' }}></div>

      <div
        className="absolute inset-0 -z-10 opacity-40 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#94a3b8 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      ></div>

      <div className="my-auto z-10 flex w-full max-w-5xl min-h-145 grid-cols-1 overflow-hidden rounded-lg border border-border/80 bg-white shadow-2xl md:grid md:grid-cols-2 justify-center">
        <div className="relative hidden flex-col justify-between bg-navy p-16 text-white md:flex overflow-hidden">
          <div className="z-10 flex items-center gap-3">
            <Image src="/InternityLogoWhiteBG.svg" alt="Logo" width={40} height={40} className="h-10 w-auto rounded-md" priority />
            <span className="text-xl font-bold tracking-tight text-bg">Internity</span>
          </div>

          <div className="z-10 mt-16 max-w-sm space-y-5">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-bg">
              Fast, Efficient, and Productive.
            </h1>
            <p className="text-sm text-bg leading-relaxed">
              Digitalisasi jurnal harian, absensi geofencing, dan rekap penilaian PKL dalam satu genggaman terintegrasi.
            </p>
          </div>

          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-navy opacity-50"></div>
          <div className="absolute -bottom-12 -left-12 h-80 w-80 rounded-full border border-navy opacity-60"></div>
          <div className="absolute -bottom-48 -right-12 h-96 w-96 rounded-full border border-navy opacity-30"></div>
        </div>

        <div className="flex flex-col justify-center px-8 py-16 sm:px-16 md:py-20 bg-white">
          <div className="w-full max-w-sm mx-auto space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-navy tracking-tight">Selamat Datang</h2>
              <p className="text-sm text-text-muted mt-1.5">Masuk untuk melanjutkan ke portal PKL</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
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
                className="w-full py-3"
              >
                {isLoading ? "Menghubungkan..." : "Masuk"}
              </Button>
            </form>

            <div className="text-center text-xs text-text-muted pt-2">
              Belum memiliki akun?{" "}
              <a href="#" className="font-semibold text-navy hover:underline">
                Hubungi Hubin Sekolah
              </a>
            </div>
          </div>
        </div>
      </div>

      <span className="text-sm text-text-muted select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
