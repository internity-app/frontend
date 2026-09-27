"use client";

import React, { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, ResetPasswordInput } from "@/schemas";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { useResetPasswordMutation, useForgotPasswordMutation, useVerifyOtpMutation } from "@/hooks/mutations/global/authMutations";
import { RefreshCw, ArrowLeft } from "lucide-react";
import { toast } from "@/lib/toast";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailParam = searchParams.get("email") ?? "";
  const tokenParam = searchParams.get("token") ?? "";

  const resetPasswordMutation = useResetPasswordMutation();
  const forgotPasswordMutation = useForgotPasswordMutation();
  const verifyOtpMutation = useVerifyOtpMutation();
  
  const isLoading = resetPasswordMutation.isPending || verifyOtpMutation.isPending;
  const isResending = forgotPasswordMutation.isPending;
  const [resendCooldown, setResendCooldown] = useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: emailParam,
      token: tokenParam.toUpperCase(),
      password: "",
      password_confirmation: "",
    },
  });

  useEffect(() => {
    if (emailParam) {
      setValue("email", emailParam);
    }
    if (tokenParam) {
      setValue("token", tokenParam.toUpperCase());
    }
  }, [emailParam, tokenParam, setValue]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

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

  const handleResendOtp = async () => {
    const email = getValues("email");
    if (!email) {
      toast.warning("Masukkan alamat email terlebih dahulu untuk mengirim ulang OTP.", "Email Kosong");
      return;
    }
    if (resendCooldown > 0 || isResending) return;

    try {
      await forgotPasswordMutation.mutateAsync({ email: email.trim() });
      setResendCooldown(60);
    } catch {
      // Error handled by interceptor/mutation onError
    }
  };

  const onSubmit = async (data: ResetPasswordInput) => {
    if (isLoading) return;

    try {
      // 1. Verify OTP to get reset_token
      const verifyRes = await verifyOtpMutation.mutateAsync({
        email: data.email.trim(),
        token: data.token.trim().toUpperCase(),
      });
      const resetToken = verifyRes.data.data.reset_token;

      // 2. Perform password reset using reset_token
      await resetPasswordMutation.mutateAsync({
        email: data.email.trim(),
        reset_token: resetToken,
        password: data.password,
        password_confirmation: data.password_confirmation,
      });

      triggerAlert(
        "Berhasil",
        "Kata sandi Anda berhasil diperbarui. Silakan gunakan kata sandi baru untuk masuk.",
        "success",
        () => {
          closeAlert();
          sessionStorage.setItem("alert_message_success", "Kata sandi berhasil diperbarui.");
          router.push("/login");
        }
      );
    } catch (error) {
      // Error is already handled globally by toast inside mutations
      console.error(error);
    }
  };

  return (
    <>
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
              Amankan Akun Anda
            </h1>
            <p className="text-sm font-light text-white/80 leading-relaxed pr-6">
              Gunakan kombinasi sandi yang kuat dan belum pernah Anda gunakan sebelumnya untuk memastikan keamanan akun.
            </p>
          </div>

          <div className="absolute -bottom-4 -right-15 z-10 w-110 h-110">
            <Image src="/ava-internity.png" alt="Robot Mascot" fill className="object-contain object-bottom" priority sizes="(max-width: 768px) 0vw, 50vw" />
          </div>
        </div>

        {/* RIGHT SIDE (Reset Password Form) */}
        <div className="flex w-full md:w-1/2 flex-col items-center justify-center p-6 sm:p-12 relative">
          
          {/* Logo */}
          <div className="md:absolute md:top-10 flex items-center justify-center gap-2 mb-6 md:mb-0">
            <Image src="/InternityLogoTransparant.svg" alt="Internity Logo" width={36} height={36} className="object-contain" priority />
            <span className="text-xl font-bold text-navy-internity">Internity</span>
          </div>

          <div className="w-full max-w-sm md:mt-8 mb-6 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-internity tracking-tight text-center">Reset Sandi</h2>
            <p className="text-sm text-gray-400 mt-2 text-center">Masukkan kode OTP dan kata sandi baru Anda</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-4">
            
            <div className="flex items-center gap-3">
              <Input
                type="text"
                {...register("token")}
                error={errors.token?.message}
                placeholder="Kode OTP"
                maxLength={6}
                className="font-bold tracking-widest text-center rounded-full py-6 px-4"
              />
              <button
                type="button"
                disabled={resendCooldown > 0 || isResending}
                onClick={handleResendOtp}
                className="shrink-0 h-14 px-5 rounded-full border border-gray-200 text-sm font-semibold text-navy-internity hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResending ? "..." : resendCooldown > 0 ? `Tunggu ${resendCooldown}s` : "Kirim Ulang"}
              </button>
            </div>

            {/* Hidden email input but included in form state */}
            <div className="hidden">
              <Input type="email" {...register("email")} />
            </div>

            <Input
              type="password"
              {...register("password")}
              error={errors.password?.message}
              placeholder="Kata Sandi Baru"
              className="rounded-full py-6 px-4"
            />

            <Input
              type="password"
              {...register("password_confirmation")}
              error={errors.password_confirmation?.message}
              placeholder="Konfirmasi Kata Sandi"
              className="rounded-full py-6 px-4"
            />

            <Button
              variant="navy-internity"
              size="lg"
              type="submit"
              isLoading={isLoading}
              className="mt-6 w-full border-0"
            >
              {isLoading ? "Menyimpan..." : "Simpan Sandi Baru"}
            </Button>
            
            <Button
              variant="ghost"
              type="button"
              onClick={() => router.push("/login")}
              size="lg"
              className="mt-2 w-full hover:bg-gray-50 font-semibold text-gray-500 transition-colors border-0 flex items-center justify-center gap-2"
            >
              <ArrowLeft size={16} />
              Kembali ke Login
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#E7EDFA] font-sans p-4 sm:p-8">
      <Suspense
        fallback={
          <div className="flex w-full max-w-5xl min-h-160 items-center justify-center rounded-4xl bg-white p-6 shadow-xl">
            <RefreshCw size={24} className="text-gray-400 animate-spin" />
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
