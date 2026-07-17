"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import AlertModal from "@/components/ui/AlertModal";
import { 
  MapPin, 
  BookOpen, 
  Calendar, 
  FileCheck, 
  Landmark, 
  Mail,
  ArrowLeft
} from "lucide-react";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  const triggerAlert = (title: string, message: string, type: "success" | "error" = "error", onConfirm?: () => void) => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: onConfirm || closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await api.post("/v1/auth/forgot-password", { email });
      
      triggerAlert(
        "Kode OTP Terkirim", 
        "Kode verifikasi OTP 6-karakter telah dikirim ke email Anda. Silakan periksa folder inbox atau spam Anda.",
        "success",
        () => {
          closeAlert();
          router.push(`/reset-password?email=${encodeURIComponent(email)}`);
        }
      );
    } catch (err: any) {
      console.error("Forgot password request failed:", err);
      
      if (err.response) {
        const data = err.response.data;
        const validationErrors = data.errors;
        const errorText = validationErrors 
          ? Object.values(validationErrors).flat().join("\n") 
          : (data.message || "Gagal mengirimkan tautan lupa kata sandi.");
        triggerAlert("Permintaan Gagal", errorText);
      } else {
        triggerAlert("Kesalahan Jaringan", "Tidak dapat terhubung ke server. Pastikan Anda memiliki koneksi internet.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative z-0 flex min-h-screen flex-col items-center justify-between bg-zinc-50 px-4 py-12 font-sans overflow-hidden">
      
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
              Restore Your Password.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Kehilangan akses akun? Masukkan email terdaftar Anda dan kami akan mengirimkan tautan aman untuk menyetel ulang kata sandi Anda.
            </p>
          </div>

          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-zinc-800 opacity-50"></div>
          <div className="absolute -bottom-12 -left-12 h-80 w-80 rounded-full border border-zinc-800 opacity-60"></div>
          <div className="absolute -bottom-48 -right-12 h-96 w-96 rounded-full border border-zinc-800 opacity-30"></div>
        </div>

        <div className="flex flex-col justify-center px-8 py-16 sm:px-16 md:py-20 bg-white">
          <div className="w-full max-w-sm mx-auto space-y-8">
            
            <button
              onClick={() => router.push("/login")}
              className="flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 transition cursor-pointer"
            >
              <ArrowLeft size={14} />
              Kembali ke Halaman Login
            </button>

            <div>
              <h2 className="text-3xl font-bold text-zinc-900 tracking-tight">Lupa Kata Sandi</h2>
              <p className="text-sm text-zinc-500 mt-1.5">Atur ulang kata sandi melalui tautan verifikasi email</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  Alamat Email Terdaftar
                </label>
                <div className="relative mt-1.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@domain.com"
                    className="block w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-10 pr-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white"
                  />
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 pointer-events-none">
                    <Mail size={16} />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-zinc-950 py-3 text-sm font-semibold text-white shadow hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-950 disabled:bg-zinc-400 transition cursor-pointer"
              >
                {isLoading ? "Mengirim Tautan..." : "Kirim Tautan Atur Ulang"}
              </button>

            </form>

          </div>
        </div>

      </div>

      <span className="text-sm text-zinc-400 select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
