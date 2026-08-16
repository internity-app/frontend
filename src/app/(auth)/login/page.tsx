"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, LoginInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import { MapPin, BookOpen, Calendar, FileCheck, Landmark, Lock, User as UserIcon } from "lucide-react";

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
  const { login, isAuthenticated, isLoading: authLoading } = useAuth();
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

  const [toastOpen, setToastOpen] = useState(false);
  const [toastTitle, setToastTitle] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "info" | "error">("success");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const showLogout = sessionStorage.getItem("show_logout_toast");
      if (showLogout === "true") {
        (async () => {
          setToastTitle("Berhasil Keluar");
          setToastMessage("Anda telah berhasil keluar dari sistem Portal PKL.");
          setToastType("success");
          setToastOpen(true);
        })();
        sessionStorage.removeItem("show_logout_toast");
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
      sessionStorage.setItem("show_login_toast", "true");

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
      } else if (err.response) {
        const status = err.response.status;
        const respData = err.response.data;

        if (status === 422 && respData.errors?.login) {
          triggerAlert(
            "Gagal Masuk",
            "Email/username atau kata sandi yang Anda masukkan salah. Silakan periksa kembali."
          );
        } else if (status === 403 && respData.message) {
          triggerAlert("Akun Tidak Aktif", respData.message);
        } else if (respData.message) {
          triggerAlert("Gagal Masuk", respData.message);
        } else {
          triggerAlert(
            "Gagal Masuk",
            "Email/username atau kata sandi yang Anda masukkan salah. Silakan periksa kembali."
          );
        }
      } else {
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

      <Toast
        isOpen={toastOpen}
        title={toastTitle}
        message={toastMessage}
        type={toastType}
        onClose={() => setToastOpen(false)}
        duration={2000}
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
