"use client";

import React, { useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import {
  Bug,
  Lightbulb,
  HelpCircle,
  Smartphone,
  Globe,
  RefreshCw,
  Edit3,
  Calendar,
  ExternalLink,
  Laptop,
  Terminal,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAppFeedbackDetailQuery } from "@/hooks/queries/system/appFeedbackQueries";
import { AppFeedbackCategory, AppFeedbackStatus } from "@/types";

const UpdateFeedbackStatusModal = dynamic(
  () => import("../_components/UpdateFeedbackStatusModal"),
  { ssr: false }
);

export default function AppFeedbackDetailPage() {
  const params = useParams();
  const feedbackId = params.id as string;
  const { hasPermission } = useAuthStore();

  const canRead = hasPermission("audit-logs:read");
  const canUpdate = hasPermission("audit-logs:read");

  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  const { data: feedback, isLoading, refetch } = useAppFeedbackDetailQuery(
    feedbackId,
    canRead && Boolean(feedbackId)
  );

  const renderCategoryBadge = (category: AppFeedbackCategory) => {
    switch (category) {
      case "bug":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-red-600/10 text-red-600 border border-red-600/20">
            <Bug size={13} />
            Bug / Masalah Teknis
          </span>
        );
      case "suggestion":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-teal-internity/10 text-teal-internity border border-teal-internity/20">
            <Lightbulb size={13} />
            Saran & Ide Fitur
          </span>
        );
      case "other":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-slate-50 text-slate-500 border border-slate-200">
            <HelpCircle size={13} />
            Pertanyaan / Lainnya
          </span>
        );
    }
  };

  const renderStatusBadge = (status: AppFeedbackStatus) => {
    switch (status) {
      case "pending":
        return <Badge variant="warning">Menunggu Tindak Lanjut</Badge>;
      case "in_investigation":
        return <Badge variant="info">Sedang Diinvestigasi</Badge>;
      case "resolved":
        return <Badge variant="success">Selesai Ditangani</Badge>;
      case "rejected":
        return <Badge variant="danger">Ditolak / Tidak Relevan</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-2">
        <RefreshCw size={28} className="text-teal-internity animate-spin" />
        <span className="text-sm font-semibold text-slate-500">Memuat detail masukan...</span>
      </div>
    );
  }

  if (!feedback) {
    return (
      <div className="p-8 text-center bg-white rounded-lg border border-slate-200">
        <p className="text-sm font-semibold text-navy-internity">Laporan Tidak Ditemukan</p>
        <p className="text-xs text-slate-500 mt-1">
          Data masukan tidak ditemukan atau Anda tidak memiliki hak akses.
        </p>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/system/app-feedbacks">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title={`Detail Masukan #${feedback.id}`}
          subtitle="Tinjauan laporan kendala atau usulan pengembangan dari pengguna aplikasi."
          backUrl="/dashboard/system/app-feedbacks"
          icon={Bug}
          action={
            canUpdate ? (
              <Button
                variant="teal-internity"
                size="md"
                onClick={() => setIsStatusModalOpen(true)}
                className="flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Edit3 size={14} />
                <span>Perbarui Status</span>
              </Button>
            ) : undefined
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Content Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Main Feedback Description Card */}
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2">
                  {renderCategoryBadge(feedback.category)}
                  {renderStatusBadge(feedback.status)}
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar size={13} />
                  <span>{formatDate(feedback.created_at)}</span>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-navy-internity">
                  {feedback.title || "Tanpa Judul Ringkas"}
                </h3>
                <div className="mt-3 text-xs leading-relaxed text-navy-internity/90 whitespace-pre-wrap bg-slate-50/40 p-4 rounded-lg border border-slate-200">
                  {feedback.description}
                </div>
              </div>
            </div>

            {/* 2. Admin Notes Card */}
            {feedback.admin_notes && (
              <div className="bg-white border border-teal-internity/30 rounded-lg p-5 shadow-sm space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-navy-internity uppercase tracking-wider">
                  <ShieldCheck size={16} className="text-teal-internity" />
                  <span>Catatan Tindak Lanjut Admin</span>
                </div>
                <div className="p-3 bg-teal-internity/5 rounded border border-teal-internity/20 text-xs text-navy-internity leading-relaxed whitespace-pre-wrap">
                  {feedback.admin_notes}
                </div>
                <p className="text-[10px] text-slate-500">
                  Terakhir diperbarui: {formatDate(feedback.updated_at)}
                </p>
              </div>
            )}

            {/* 3. Screenshot Card */}
            {feedback.screenshot && (
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-navy-internity uppercase tracking-wider">
                    Lampiran Tangkapan Layar
                  </h4>
                  <a
                    href={feedback.screenshot.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-teal-internity hover:underline font-semibold flex items-center gap-1"
                  >
                    <span>Buka Ukuran Penuh</span>
                    <ExternalLink size={12} />
                  </a>
                </div>

                <div
                  className="relative h-80 w-full rounded-lg border border-slate-200 bg-slate-50/50 overflow-hidden cursor-pointer group"
                  onClick={() => setIsImageZoomed(true)}
                  title="Klik untuk memperbesar gambar"
                >
                  <Image
                    src={feedback.screenshot.url}
                    alt={feedback.screenshot.original_name || "Screenshot"}
                    fill
                    className="object-contain transition-transform group-hover:scale-[1.02]"
                    unoptimized
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>{feedback.screenshot.original_name}</span>
                  <span>
                    {(feedback.screenshot.file_size / 1024).toFixed(1)} KB •{" "}
                    {feedback.screenshot.mime_type}
                  </span>
                </div>
              </div>
            )}

            {/* 4. Technical Logs Card */}
            {feedback.logs && (
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-navy-internity uppercase tracking-wider">
                  <Terminal size={15} className="text-slate-500" />
                  <span>Log Error Teknis</span>
                </div>
                <pre className="p-3 bg-navy-internity text-slate-100 rounded text-[11px] font-mono overflow-x-auto max-h-60 leading-tight">
                  {feedback.logs}
                </pre>
              </div>
            )}
          </div>

          {/* Sidebar Metadata Column (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Reporter Profile */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-2.5">
                Informasi Pelapor
              </h4>

              {feedback.user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-teal-internity/10 text-teal-internity font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                      {feedback.user.avatar ? (
                        <Image
                          src={feedback.user.avatar}
                          alt={feedback.user.full_name}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                          unoptimized
                        />
                      ) : (
                        feedback.user.full_name?.charAt(0).toUpperCase() || "U"
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy-internity truncate">
                        {feedback.user.full_name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{feedback.user.email}</p>
                      <p className="text-[10px] text-slate-500">@{feedback.user.username}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <UserIcon size={16} />
                  <span>Pengguna Anonim / Tamu</span>
                </div>
              )}
            </div>

            {/* Platform & Environment */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
              <h4 className="text-xs font-bold text-navy-internity uppercase tracking-wider border-b border-slate-200 pb-2.5">
                Lingkungan Sistem
              </h4>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Platform Klien</span>
                  <span className="font-semibold text-navy-internity flex items-center gap-1">
                    {feedback.client_type === "web" ? (
                      <>
                        <Globe size={13} className="text-teal-internity" />
                        Web Browser
                      </>
                    ) : (
                      <>
                        <Smartphone size={13} className="text-teal-internity" />
                        Mobile App
                      </>
                    )}
                  </span>
                </div>

                {feedback.ip_address && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">IP Address</span>
                    <span className="font-mono text-[11px] text-navy-internity font-semibold">
                      {feedback.ip_address}
                    </span>
                  </div>
                )}

                {feedback.user_agent && (
                  <div className="pt-2 border-t border-slate-200/60">
                    <span className="text-[11px] text-slate-500 block mb-1">User Agent:</span>
                    <p className="text-[10px] font-mono text-navy-internity/80 bg-slate-50 p-2 rounded border border-slate-200 break-all leading-tight">
                      {feedback.user_agent}
                    </p>
                  </div>
                )}

                {feedback.device_info && (
                  <div className="pt-2 border-t border-slate-200/60 space-y-1">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Laptop size={12} />
                      Detail Perangkat:
                    </span>
                    <pre className="text-[10px] font-mono text-navy-internity/80 bg-slate-50 p-2 rounded border border-slate-200 overflow-x-auto leading-tight">
                      {JSON.stringify(feedback.device_info, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Update Status Modal */}
        <UpdateFeedbackStatusModal
          isOpen={isStatusModalOpen}
          feedback={feedback}
          onClose={() => setIsStatusModalOpen(false)}
          onSuccess={() => refetch()}
        />

        {/* Zoomed Image Modal */}
        {isImageZoomed && feedback.screenshot && (
          <div
            className="fixed inset-0 z-50 bg-navy-internity/80 flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in"
            onClick={() => setIsImageZoomed(false)}
          >
            <div className="relative max-w-4xl max-h-[90vh] w-full h-[80vh]">
              <Image
                src={feedback.screenshot.url}
                alt="Screenshot Full"
                fill
                className="object-contain"
                unoptimized
              />
            </div>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
