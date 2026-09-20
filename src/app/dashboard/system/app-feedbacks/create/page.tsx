"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Bug,
  Lightbulb,
  HelpCircle,
  Upload,
  X,
  Send,
  Info,
  Laptop,
} from "lucide-react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { useSubmitAppFeedbackMutation } from "@/hooks/mutations/system/appFeedbackMutations";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { AppFeedbackCategory } from "@/types";

export default function CreateAppFeedbackPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { hasRole, hasPermission } = useAuthStore();
  const canReadFeedback = hasRole(ROLE_IDS.SUPER_ADMIN) || hasPermission("audit-logs:read");

  const [category, setCategory] = useState<AppFeedbackCategory>("bug");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [logs, setLogs] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deviceInfo] = useState<Record<string, unknown> | null>(() => {
    if (typeof window !== "undefined") {
      return {
        userAgent: navigator.userAgent,
        screen_resolution: `${window.screen.width}x${window.screen.height}`,
        language: navigator.language,
        platform: navigator.platform,
        pathname: window.location.pathname,
      };
    }
    return null;
  });

  const submitFeedbackMutation = useSubmitAppFeedbackMutation(() => {
    if (canReadFeedback) {
      router.push("/dashboard/system/app-feedbacks");
    } else {
      router.push("/dashboard");
    }
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMsg(null);

    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg("Ukuran berkas tangkapan layar maksimal 5MB.");
        return;
      }
      if (!["image/jpeg", "image/png", "image/webp", "image/jpg"].includes(file.type)) {
        setErrorMsg("Format berkas harus JPEG, PNG, atau WebP.");
        return;
      }
      setScreenshotFile(file);
      setScreenshotPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveScreenshot = () => {
    setScreenshotFile(null);
    if (screenshotPreview) {
      URL.revokeObjectURL(screenshotPreview);
    }
    setScreenshotPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!description.trim() || description.trim().length < 5) {
      setErrorMsg("Deskripsi masukan minimal 5 karakter.");
      return;
    }

    const formData = new FormData();
    formData.append("client_type", "web");
    formData.append("category", category);
    if (title.trim()) formData.append("title", title.trim());
    formData.append("description", description.trim());
    if (screenshotFile) formData.append("screenshot", screenshotFile);
    if (deviceInfo) formData.append("device_info", JSON.stringify(deviceInfo));
    if (logs.trim()) formData.append("logs", logs.trim());

    try {
      await submitFeedbackMutation.mutateAsync(formData);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(
        error.response?.data?.message || "Gagal mengirim masukan. Silakan coba kembali."
      );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <SubpageHeader
        title="Kirim Masukan atau Laporan Bug"
        subtitle="Sampaikan kendala sistem, laporan bug, atau usulan fitur baru demi perbaikan aplikasi."
        backUrl={canReadFeedback ? "/dashboard/system/app-feedbacks" : undefined}
        icon={Bug}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {errorMsg && (
          <div className="p-4 bg-danger/10 border border-danger/20 rounded-lg text-xs font-semibold text-danger flex items-center gap-2">
            <Info size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Category Selection Cards */}
        <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-navy">
            Kategori Laporan *
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Option Bug */}
            <button
              type="button"
              onClick={() => setCategory("bug")}
              className={`p-4 rounded-lg border text-left transition-all flex flex-col gap-2 ${
                category === "bug"
                  ? "border-danger bg-danger/5 ring-1 ring-danger"
                  : "border-border bg-white hover:bg-bg/60"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold ${
                  category === "bug" ? "bg-danger text-white" : "bg-danger/10 text-danger"
                }`}
              >
                <Bug size={18} />
              </div>
              <div>
                <p className="text-xs font-bold text-navy">Bug / Error Sistem</p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Kendala fitur rusak, tombol tidak responsif, atau error server.
                </p>
              </div>
            </button>

            {/* Option Suggestion */}
            <button
              type="button"
              onClick={() => setCategory("suggestion")}
              className={`p-4 rounded-lg border text-left transition-all flex flex-col gap-2 ${
                category === "suggestion"
                  ? "border-teal bg-teal/5 ring-1 ring-teal"
                  : "border-border bg-white hover:bg-bg/60"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold ${
                  category === "suggestion" ? "bg-teal text-white" : "bg-teal/10 text-teal"
                }`}
              >
                <Lightbulb size={18} />
              </div>
              <div>
                <p className="text-xs font-bold text-navy">Saran & Ide Fitur</p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Usulan peningkatan kenyamanan atau ide fitur baru.
                </p>
              </div>
            </button>

            {/* Option Other */}
            <button
              type="button"
              onClick={() => setCategory("other")}
              className={`p-4 rounded-lg border text-left transition-all flex flex-col gap-2 ${
                category === "other"
                  ? "border-navy bg-navy/5 ring-1 ring-navy"
                  : "border-border bg-white hover:bg-bg/60"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold ${
                  category === "other" ? "bg-navy text-white" : "bg-bg text-text-muted"
                }`}
              >
                <HelpCircle size={18} />
              </div>
              <div>
                <p className="text-xs font-bold text-navy">Pertanyaan / Lainnya</p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Kendala umum atau masukan yang tidak tergolong bug/saran.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* 2. Main Content Inputs */}
        <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
          <div>
            <Input
              label="Judul Ringkas (Opsional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="cth. Tombol Simpan Jurnal tidak merespons di HP"
              maxLength={200}
            />
          </div>

          <div>
            <Textarea
              label="Deskripsi Masalah / Masukan *"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan secara detail apa yang terjadi, langkah-langkah untuk mereproduksi kendala, atau ekspektasi yang diharapkan..."
              rows={5}
              maxLength={5000}
              required
            />
            <p className="text-[11px] text-text-muted text-right mt-1">
              {description.length}/5000 karakter (minimal 5)
            </p>
          </div>

          {/* Screenshot Upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
              Lampiran Tangkapan Layar (Screenshot)
            </label>

            {screenshotPreview ? (
              <div className="relative rounded-lg border border-border overflow-hidden bg-bg/50 p-2 max-w-sm">
                <div className="relative h-44 w-full rounded overflow-hidden">
                  <Image
                    src={screenshotPreview}
                    alt="Preview Screenshot"
                    fill
                    className="object-contain"
                    unoptimized
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-text-muted">
                  <span className="truncate max-w-50">{screenshotFile?.name}</span>
                  <button
                    type="button"
                    onClick={handleRemoveScreenshot}
                    className="text-danger hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <X size={14} />
                    Hapus
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border hover:border-teal rounded-lg p-6 text-center cursor-pointer transition-colors bg-bg/20 hover:bg-teal/5"
              >
                <div className="w-10 h-10 rounded-full bg-teal/10 text-teal flex items-center justify-center mx-auto mb-2">
                  <Upload size={20} />
                </div>
                <p className="text-xs font-bold text-navy">Klik untuk mengunggah tangkapan layar</p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Format yang didukung: PNG, JPG, JPEG, WebP (Maksimal 5MB)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            )}
          </div>

          {/* Diagnostic Logs (Optional) */}
          <div>
            <Textarea
              label="Log / Pesan Error Teknis (Opsional)"
              value={logs}
              onChange={(e) => setLogs(e.target.value)}
              placeholder="Salin teks pesan error konsol atau kode status jika tersedia..."
              rows={3}
            />
          </div>

          {/* Device Info Summary */}
          {deviceInfo && (
            <div className="p-3 bg-bg/60 rounded border border-border flex items-start gap-2.5 text-text-muted">
              <Laptop size={16} className="text-teal shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <span className="font-semibold text-navy">Informasi Perangkat: </span>
                Sistem akan menyertakan data browser ({String(deviceInfo.platform)}, Layar:{" "}
                {String(deviceInfo.screen_resolution)}) secara otomatis untuk memudahkan tim teknis
                melakukan investigasi.
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {canReadFeedback && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => router.push("/dashboard/system/app-feedbacks")}
              disabled={submitFeedbackMutation.isPending}
            >
              Batal
            </Button>
          )}

          <Button
            type="submit"
            variant="solid"
            size="md"
            isLoading={submitFeedbackMutation.isPending}
            disabled={submitFeedbackMutation.isPending || description.trim().length < 5}
            className="flex items-center gap-1.5 shadow-sm"
          >
            <Send size={14} />
            <span>Kirim Masukan</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
