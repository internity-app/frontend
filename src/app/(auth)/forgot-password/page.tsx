"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, ForgotPasswordInput } from "@/schemas";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { ArrowLeft } from "lucide-react";
import { useForgotPasswordMutation } from "@/hooks/mutations/global/authMutations";
import { AxiosError } from "axios";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const forgotPasswordMutation = useForgotPasswordMutation();
  const isLoading = forgotPasswordMutation.isPending;
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (cooldown > 0) {
      timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "info" | "warning";
    onConfirm?: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
  });

  const triggerAlert = (
    title: string,
    message: string,
    type: "success" | "error" | "info" | "warning" = "error",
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
    if (isLoading || cooldown > 0) return;

    try {
      await forgotPasswordMutation.mutateAsync({ email: data.email.trim() });

      triggerAlert(
        "Kode OTP Terkirim",
        "Kode verifikasi 6-karakter telah dikirim ke email Anda.",
        "success",
        () => {
          closeAlert();
          router.push(`/reset-password?email=${encodeURIComponent(data.email.trim())}`);
        }
      );
    } catch (error: unknown) {
      const axiosError = error as AxiosError;
      if (axiosError?.response?.status === 429) {
        const retryAfter = axiosError.response.headers?.['retry-after'];
        setCooldown(retryAfter ? parseInt(retryAfter as string, 10) : 60);
        triggerAlert("Terlalu Banyak Percobaan", "Tunggu beberapa saat lagi untuk mengirim ulang kode OTP.", "error");
        return;
      }
      console.error(error);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#E7EDFA] font-sans p-4 sm:p-8">
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={alertConfig.onConfirm || closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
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
              Atur Ulang Sandi
            </h1>
            <p className="text-sm font-light text-white/80 leading-relaxed pr-6">
              Sistem akan mengirimkan kode verifikasi OTP agar Anda dapat mengakses kembali akun Anda.
            </p>
          </div>

          {/* Mascot Image (Placeholder) */}
          <div className="absolute -bottom-4 -right-15 z-10 w-110 h-110">
            <Image src="/ava-internity.png" alt="Robot Mascot" fill className="object-contain object-bottom" priority sizes="(max-width: 768px) 0vw, 50vw" />
          </div>
        </div>

        {/* RIGHT SIDE (Forgot Password Form) */}
        <div className="flex w-full md:w-1/2 flex-col items-center justify-center p-6 sm:p-12 relative">
          
          {/* Logo */}
          <div className="md:absolute md:top-10 flex items-center justify-center gap-2 mb-6 md:mb-0">
            <Image src="/InternityLogoTransparant.svg" alt="Internity Logo" width={36} height={36} className="object-contain" priority />
            <span className="text-xl font-bold text-navy-internity">Internity</span>
          </div>

          <div className="w-full max-w-sm md:mt-12 mb-8">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/login")}
              className="flex items-center gap-2 -ml-3 mb-4"
            >
              <ArrowLeft size={16} />
              <span className="text-sm font-medium">Back to login</span>
            </Button>
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-internity tracking-tight text-center">Recovery</h2>
            <p className="text-sm text-gray-400 mt-2 text-center">Enter your registered email address</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-4">
            <Input
              type="email"
              {...register("email")}
              error={errors.email?.message}
              placeholder="Email Address"
              className="rounded-full py-6 px-4"
            />

            <Button
              type="submit"
              variant="navy-internity"
              isLoading={isLoading || cooldown > 0}
              size="lg"
              className="mt-6 w-full border-0"
            >
              {isLoading ? "Mengirim OTP..." : cooldown > 0 ? `Tunggu ${cooldown} detik...` : "Send OTP"}
            </Button>
          </form>

        </div>
      </div>
    </div>
  );
}

