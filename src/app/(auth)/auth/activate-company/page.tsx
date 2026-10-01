"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RefreshCw, AlertTriangle } from "lucide-react";

import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";

import { activateCompanySchema, ActivateCompanyPayload } from "@/schemas/global/authSchema";
import { useVerifyInvitationQuery } from "@/hooks/queries/global/authQueries";
import { useActivateCompanyMutation } from "@/hooks/mutations/global/authMutations";
import { useAlertModal } from "@/hooks";

function ActivationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") as string;

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const { data: verificationData, isLoading: isVerifying, error: verifyError } = useVerifyInvitationQuery(token);
  
  const activateMutation = useActivateCompanyMutation(token);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ActivateCompanyPayload>({
    resolver: zodResolver(activateCompanySchema),
  });

  const onSubmit = async (data: ActivateCompanyPayload) => {
    if (activateMutation.isPending) return;

    try {
      await activateMutation.mutateAsync(data);
      
      showAlert({
        title: "Aktivasi Berhasil",
        message: "Akun perusahaan Anda telah berhasil diaktifkan. Silakan login menggunakan kata sandi yang baru saja Anda buat.",
        variant: "success",
        onConfirm: () => {
          closeAlert();
          sessionStorage.setItem("alert_message_success", "Akun berhasil diaktifkan.");
          router.push("/login");
        }
      });
    } catch {
      // Error is handled globally via toast in the mutation, but we can also trigger alert if needed
    }
  };

  // If verifying token
  if (isVerifying) {
    return (
      <div className="flex w-full max-w-5xl min-h-150 items-center justify-center rounded-4xl bg-white p-6 shadow-xl">
        <div className="flex flex-col items-center text-slate-400">
          <RefreshCw size={32} className="animate-spin mb-4 text-teal-internity" />
          <p>Memverifikasi undangan Anda...</p>
        </div>
      </div>
    );
  }

  // If token invalid/expired
  if (verifyError || !verificationData) {
    return (
      <div className="flex w-full max-w-5xl min-h-150 flex-col items-center justify-center rounded-4xl bg-white p-6 shadow-xl text-center space-y-4">
        <AlertTriangle size={64} className="text-red-500 mb-2" />
        <h2 className="text-2xl font-bold text-navy-internity">Undangan Tidak Valid</h2>
        <p className="text-slate-500 max-w-md">
          Tautan undangan perusahaan ini sudah tidak berlaku, kadaluarsa, atau telah digunakan. 
          Silakan hubungi pihak sekolah untuk mengirimkan ulang undangan.
        </p>
        <Button onClick={() => router.push("/login")} variant="outline" className="mt-4">
          Kembali ke Login
        </Button>
      </div>
    );
  }

  return (
    <>
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
        onConfirm={alertConfig.onConfirm}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
      />
      <div className="flex w-full max-w-5xl min-h-160 flex-col md:flex-row rounded-4xl bg-white p-6 overflow-hidden shadow-xl">
        
        {/* LEFT SIDE (Hero) */}
        <div className="relative hidden w-1/2 flex-col rounded-4xl bg-linear-to-br from-navy-internity via-navy-internity to-teal-internity p-12 md:flex overflow-hidden">
          <div className="absolute -bottom-10 -right-10 w-97 h-97 rounded-tl-full bg-teal-internity opacity-40 mix-blend-screen" />
          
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
              Bergabung Bersama Kami
            </h1>
            <p className="text-sm font-light text-white/80 leading-relaxed pr-6">
              Lengkapi profil Anda untuk mengaktifkan akun perusahaan dan mulai mengelola kegiatan PKL dengan lebih mudah.
            </p>
          </div>

          <div className="absolute -bottom-4 -right-15 z-10 w-110 h-110">
            <Image src="/ava-internity.png" alt="Robot Mascot" fill className="object-contain object-bottom" priority sizes="(max-width: 768px) 0vw, 50vw" />
          </div>
        </div>

        {/* RIGHT SIDE (Form) */}
        <div className="flex w-full md:w-1/2 flex-col p-6 sm:p-12 relative overflow-y-auto max-h-[85vh]">
          
          <div className="flex items-center gap-2 mb-8">
            <Image src="/InternityLogoTransparant.svg" alt="Internity Logo" width={32} height={32} className="object-contain" priority />
            <span className="text-xl font-bold text-navy-internity">Internity</span>
          </div>

          <div className="mb-6">
            <h2 className="text-3xl font-bold text-navy-internity tracking-tight">Aktivasi Akun</h2>
            <p className="text-sm text-gray-500 mt-2">
              Undangan dari: <span className="font-semibold text-navy-internity">{verificationData.school?.name || "Sekolah"}</span>
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
            <Input
              label="Nama Lengkap PIC"
              type="text"
              {...register("pic_name")}
              error={errors.pic_name?.message}
              placeholder="Cth: Budi Santoso"
            />
            
            <Input
              label="Jabatan PIC"
              type="text"
              {...register("position")}
              error={errors.position?.message}
              placeholder="Cth: HR Manager"
            />
            
            <Input
              label="Nomor Telepon / WhatsApp"
              type="tel"
              {...register("phone")}
              error={errors.phone?.message}
              placeholder="Cth: 081234567890"
            />

            <div className="border-t border-slate-300 my-4 pt-4"></div>

            <Input
              label="Sandi Baru"
              type="password"
              {...register("password")}
              error={errors.password?.message}
              placeholder="Sandi minimal 8 karakter"
            />

            <Input
              label="Konfirmasi Sandi Baru"
              type="password"
              {...register("password_confirmation")}
              error={errors.password_confirmation?.message}
              placeholder="Ulangi sandi"
            />

            <Button
              variant="navy-internity"
              size="lg"
              type="submit"
              isLoading={activateMutation.isPending}
              className="mt-6 w-full border-0"
            >
              {activateMutation.isPending ? "Mengaktifkan..." : "Aktifkan Akun"}
            </Button>
            
          </form>
        </div>
      </div>
    </>
  );
}

export default function CompanyActivationPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#E7EDFA] font-sans p-4 sm:p-8">
      <Suspense
        fallback={
          <div className="flex w-full max-w-5xl min-h-160 items-center justify-center rounded-4xl bg-white p-6 shadow-xl">
            <RefreshCw size={24} className="text-gray-400 animate-spin" />
          </div>
        }
      >
        <ActivationForm />
      </Suspense>
    </div>
  );
}
