"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import { 
  MapPin, 
  BookOpen, 
  Calendar, 
  FileCheck, 
  Landmark, 
  Eye, 
  EyeOff, 
  Lock, 
  User as UserIcon
} from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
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
        setToastTitle("Berhasil Keluar");
        setToastMessage("Anda telah berhasil keluar dari sistem Portal PKL.");
        setToastType("success");
        setToastOpen(true);
        sessionStorage.removeItem("show_logout_toast");
      }

      const successMsg = sessionStorage.getItem("alert_message_success");
      if (successMsg) {
        setAlertTitle("Berhasil");
        setAlertMessage(successMsg);
        setAlertOpen(true);
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const triggerAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await login(identifier, password, rememberMe);
      sessionStorage.setItem("show_login_toast", "true");
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Login failed:", err);
      
      if (err.message === "ROLE_RESTRICTED") {
        triggerAlert(
          "Akses Ditolak", 
          "Siswa dan Orang Tua hanya diperbolehkan masuk melalui Aplikasi Mobile."
        );
      } else if (err.response) {
        const status = err.response.status;
        const data = err.response.data;

        if (status === 422 && data.errors?.login) {
          triggerAlert(
            "Gagal Masuk", 
            "Email/username atau kata sandi yang Anda masukkan salah. Silakan periksa kembali."
          );
        } else if (status === 403 && data.message) {
          triggerAlert("Akun Tidak Aktif", data.message);
        } else if (data.message) {
          triggerAlert("Gagal Masuk", data.message);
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
    <div className="relative z-0 flex min-h-screen flex-col items-center justify-between bg-zinc-50 px-4 py-12 font-sans overflow-hidden">
      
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
          backgroundSize: "24px 24px"
        }}
      ></div>

      <div className="absolute -top-40 -left-40 -z-20 h-[500px] w-[500px] rounded-full bg-blue-300/40 blur-[100px]"></div>
      <div className="absolute -bottom-40 -right-40 -z-20 h-[500px] w-[500px] rounded-full bg-blue-400/20 blur-[100px]"></div>

      <div className="absolute top-16 left-12 -z-10 -rotate-12 text-zinc-300 hidden md:block">
        <MapPin size={72} strokeWidth={1} />
      </div>
      <div className="absolute top-24 right-16 -z-10 rotate-12 text-zinc-300 hidden md:block">
        <BookOpen size={80} strokeWidth={1} />
      </div>
      <div className="absolute bottom-28 left-20 -z-10 -rotate-6 text-zinc-300 hidden md:block">
        <Calendar size={76} strokeWidth={1} />
      </div>
      <div className="absolute bottom-20 right-24 -z-10 rotate-45 text-zinc-300 hidden md:block">
        <FileCheck size={84} strokeWidth={1} />
      </div>
      <div className="absolute top-[45%] left-24 -z-10 rotate-12 text-zinc-300 hidden md:block">
        <Landmark size={68} strokeWidth={1} />
      </div>

      <div className="my-auto z-10 flex w-full max-w-5xl min-h-[580px] grid-cols-1 overflow-hidden rounded-lg border border-zinc-200/80 bg-white shadow-2xl md:grid md:grid-cols-2 justify-center">
        
        <div className="relative hidden flex-col justify-between bg-zinc-900 p-16 text-white md:flex overflow-hidden">
          <div className="z-10 flex items-center gap-3">
            <div className="grid grid-cols-3 gap-1">
              <div className="h-2.5 w-2.5 rounded bg-white"></div>
              <div className="h-2.5 w-2.5 rounded bg-white"></div>
              <div className="h-2.5 w-2.5 rounded bg-white"></div>
              <div className="h-2.5 w-2.5 rounded bg-white"></div>
              <div className="h-2.5 w-2.5 rounded bg-zinc-600"></div>
              <div className="h-2.5 w-2.5 rounded bg-zinc-600"></div>
              <div className="h-2.5 w-2.5 rounded bg-white"></div>
              <div className="h-2.5 w-2.5 rounded bg-zinc-600"></div>
              <div className="h-2.5 w-2.5 rounded bg-zinc-600"></div>
            </div>
            <span className="text-xl font-bold tracking-tight">Internity</span>
          </div>

          <div className="z-10 mt-16 max-w-sm space-y-5">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
              Fast, Efficient, and Productive.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Digitalisasi jurnal harian, absensi geofencing, dan rekap penilaian PKL dalam satu genggaman terintegrasi.
            </p>
          </div>

          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-zinc-800 opacity-50"></div>
          <div className="absolute -bottom-12 -left-12 h-80 w-80 rounded-full border border-zinc-800 opacity-60"></div>
          <div className="absolute -bottom-48 -right-12 h-96 w-96 rounded-full border border-zinc-800 opacity-30"></div>
        </div>

        <div className="flex flex-col justify-center px-8 py-16 sm:px-16 md:py-20 bg-white">
          <div className="w-full max-w-sm mx-auto space-y-8">
            
            <div>
              <h2 className="text-3xl font-bold text-zinc-900 tracking-tight">Selamat Datang</h2>
              <p className="text-sm text-zinc-500 mt-1.5">Masuk untuk melanjutkan ke portal PKL</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  Email atau Username
                </label>
                <div className="relative mt-1.5">
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan email, username, atau NIP/NIS"
                    className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-10 pr-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white"
                  />
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 pointer-events-none">
                    <UserIcon size={16} />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi Anda"
                    className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-10 pr-10 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white"
                  />
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 pointer-events-none">
                    <Lock size={16} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400 hover:text-zinc-600"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-xs text-zinc-600 cursor-pointer select-none">
                    Ingat saya selama 7 hari
                  </label>
                </div>
                <Link href="/forgot-password" className="text-xs font-bold text-zinc-950 hover:underline">
                  Lupa kata sandi?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-zinc-950 py-3 text-sm font-semibold text-white shadow hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-950 disabled:bg-zinc-400 transition cursor-pointer"
              >
                {isLoading ? "Menghubungkan..." : "Masuk"}
              </button>

            </form>

            <div className="text-center text-xs text-zinc-500 pt-2">
              Belum memiliki akun?{" "}
              <a href="#" className="font-semibold text-zinc-800 hover:underline">
                Hubungi Hubin Sekolah
              </a>
            </div>

          </div>
        </div>

      </div>

      <span className="text-sm text-zinc-400 select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
