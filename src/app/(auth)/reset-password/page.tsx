"use client";

import Image from "next/image";

import React, { useState, useEffect, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { 
  MapPin, 
  BookOpen, 
  Calendar, 
  FileCheck, 
  Landmark, 
  Lock,
  Mail,
  ArrowLeft,
  RefreshCw
} from "lucide-react";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const emailParam = searchParams.get("email") ?? "";

  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  
  const [isLoading, setIsLoading] = useState(false);
  const isLoadingRef = useRef(false);
  
  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
    }
    const tokenParam = searchParams.get("token") ?? "";
    if (tokenParam) {
      setToken(tokenParam);
    }
  }, [emailParam, searchParams]);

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
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;
    setIsLoading(true);
    
    if (!token.trim()) {
      triggerAlert("OTP Wajib Diisi", "Silakan masukkan 6-karakter kode verifikasi OTP yang dikirim ke email Anda.");
      isLoadingRef.current = false;
      setIsLoading(false);
      return;
    }

    if (password !== passwordConfirmation) {
      triggerAlert("Kombinasi Tidak Cocok", "Kata sandi baru dan konfirmasi kata sandi tidak sama.");
      isLoadingRef.current = false;
      setIsLoading(false);
      return;
    }

    try {
      await api.post("/v1/auth/forgot-password/reset", {
        token: token.trim(),
        email,
        password,
        password_confirmation: passwordConfirmation
      });
      
      sessionStorage.setItem("alert_message_success", "Kata sandi akun Anda berhasil diset ulang! Silakan masuk menggunakan kata sandi baru Anda.");
      router.push("/login");
    } catch (err: any) {
      console.error("Reset password request failed:", err);
      
      if (err.response) {
        const data = err.response.data;
        const validationErrors = data.errors;
        const errorText = validationErrors 
          ? Object.values(validationErrors).flat().join("\n") 
          : (data.message || "Gagal menyetel ulang kata sandi Anda. Kode OTP mungkin telah kedaluwarsa atau tidak valid.");
        triggerAlert("Penyetelan Ulang Gagal", errorText);
      } else {
        triggerAlert("Kesalahan Jaringan", "Tidak dapat terhubung ke server. Periksa jaringan Anda.");
      }

      isLoadingRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="my-auto z-10 flex w-full max-w-5xl min-h-145 grid-cols-1 overflow-hidden rounded-lg border border-zinc-200/80 bg-white shadow-2xl md:grid md:grid-cols-2 justify-center">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onConfirm || closeAlert}
      />

      <div className="relative hidden flex-col justify-between bg-zinc-900 p-16 text-white md:flex overflow-hidden">
        <div className="z-10 flex items-center gap-3">
          <Image src="/InternityLogoWhiteBG.svg" alt="Logo" width={160} height={40} className="h-10 w-auto rounded-md" />
          <span className="text-xl font-bold tracking-tight text-zinc-50">Internity</span>
        </div>

        <div className="z-10 mt-16 max-w-sm space-y-5">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-zinc-50">
            Create a New Password.
          </h1>
          <p className="text-sm text-zinc-100 leading-relaxed">
            Pilih kata sandi yang kuat dan aman untuk melindungi hak akses dan data akun Anda di Portal Jurnal PKL.
          </p>
        </div>

        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-zinc-800 opacity-50"></div>
        <div className="absolute -bottom-12 -left-12 h-80 w-80 rounded-full border border-zinc-800 opacity-60"></div>
        <div className="absolute -bottom-48 -right-12 h-96 w-96 rounded-full border border-zinc-800 opacity-30"></div>
      </div>

      <div className="flex flex-col justify-center px-8 py-16 sm:px-16 md:py-20 bg-white">
        <div className="w-full max-w-sm mx-auto space-y-8">
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/login")}
            className="flex items-center gap-2 -ml-3 text-zinc-500 hover:text-zinc-950"
          >
            <ArrowLeft size={14} />
            Batal & Kembali ke Login
          </Button>

          <div>
            <h2 className="text-3xl font-bold text-zinc-950 tracking-tight">Kata Sandi Baru</h2>
            <p className="text-sm text-zinc-500 mt-1.5">Masukkan kata sandi baru untuk memulihkan akun Anda</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            <Input
              label="Alamat Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@sekolah.sch.id"
              disabled={!!emailParam}
              icon={<Mail size={16} />}
            />

            <Input
              label="Kode Verifikasi OTP (6 Karakter)"
              type="text"
              required
              maxLength={6}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Contoh: X8Y7Z2"
              className="font-mono uppercase tracking-widest"
              icon={<FileCheck size={16} />}
            />

            <Input
              label="Kata Sandi Baru"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              icon={<Lock size={16} />}
            />

            <Input
              label="Konfirmasi Kata Sandi Baru"
              type="password"
              required
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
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
    <div className="relative z-0 flex min-h-screen flex-col items-center justify-between bg-zinc-50 px-4 py-12 font-sans overflow-hidden">
      
      <div 
        className="absolute inset-0 -z-30 opacity-[0.8]"
        style={{
          backgroundImage: "radial-gradient(#d4d4d8 1.5px, transparent 1.5px)",
          backgroundSize: "24px 24px"
        }}
      ></div>

      <div className="absolute -top-40 -left-40 -z-20 h-125 w-125 rounded-full bg-blue-300/40 blur-[100px]"></div>
      <div className="absolute -bottom-40 -right-40 -z-20 h-125 w-125 rounded-full bg-blue-400/20 blur-[100px]"></div>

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

      <Suspense fallback={
        <div className="my-auto z-10 flex w-full max-w-5xl min-h-145 items-center justify-center bg-white border border-zinc-200 rounded-lg shadow-2xl">
          <RefreshCw size={28} className="text-zinc-400 animate-spin" />
        </div>
      }>
        <ResetPasswordForm />
      </Suspense>

      <span className="text-sm text-zinc-400 select-none mt-4 text-center">
        Copyright © Internity | Hak Cipta Dilindungi Undang-Undang
      </span>
    </div>
  );
}
