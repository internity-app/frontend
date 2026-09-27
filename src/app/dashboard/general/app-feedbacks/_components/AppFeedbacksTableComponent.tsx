"use client";

import React from "react";
import Image from "next/image";
import { AxiosError } from "axios";
import {
  Eye,
  Edit2,
  Paperclip,
  Bug,
  Lightbulb,
  HelpCircle,
  Smartphone,
  Globe,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { AppFeedback, AppFeedbackCategory, AppFeedbackStatus, ApiErrorResponse } from "@/types";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

interface AppFeedbacksTableComponentProps {
  feedbacks: AppFeedback[];
  isLoading: boolean;
  error: AxiosError<ApiErrorResponse> | null;
  canUpdate?: boolean;
  currentPage?: number;
  perPage?: number;
  onDetail: (feedback: AppFeedback) => void;
  onUpdateStatus?: (feedback: AppFeedback) => void;
}

export function AppFeedbacksTableComponent({
  feedbacks,
  isLoading,
  error,
  canUpdate = false,
  currentPage = 1,
  perPage = 10,
  onDetail,
  onUpdateStatus,
}: AppFeedbacksTableComponentProps) {
  const renderCategoryBadge = (category: AppFeedbackCategory) => {
    switch (category) {
      case "bug":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-red-600/10 text-red-600 border border-red-600/20">
            <Bug size={11} />
            Bug
          </span>
        );
      case "suggestion":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-internity/10 text-teal-internity border border-teal-internity/20">
            <Lightbulb size={11} />
            Saran
          </span>
        );
      case "other":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-50 text-slate-500 border border-slate-200">
            <HelpCircle size={11} />
            Lainnya
          </span>
        );
    }
  };

  const renderStatusBadge = (status: AppFeedbackStatus) => {
    switch (status) {
      case "pending":
        return <Badge variant="warning">Menunggu</Badge>;
      case "in_investigation":
        return <Badge variant="info">Sedang Ditangani</Badge>;
      case "resolved":
        return <Badge variant="success">Selesai</Badge>;
      case "rejected":
        return <Badge variant="danger">Ditolak</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  if (error) {
    return (
      <div className="p-8 text-center bg-white">
        <div className="w-12 h-12 rounded-full bg-red-600/10 text-red-600 flex items-center justify-center mx-auto mb-3">
          <AlertCircle size={24} />
        </div>
        <p className="text-sm font-semibold text-navy-internity">Gagal Memuat Data</p>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          {error.response?.data?.message || "Terjadi kesalahan saat memuat data masukan pengguna."}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left text-xs text-navy-internity border-collapse">
        <thead className="bg-slate-50/60 border-b border-slate-200 uppercase text-[11px] font-semibold text-slate-500 tracking-wider">
          <tr>
            <th className="py-3.5 px-4 w-12 text-center">No</th>
            <th className="py-3.5 px-4 min-w-[180px]">Pelapor</th>
            <th className="py-3.5 px-4 min-w-[130px]">Kategori & Platform</th>
            <th className="py-3.5 px-4 min-w-[250px]">Laporan Masukan</th>
            <th className="py-3.5 px-4 min-w-[130px]">Status</th>
            <th className="py-3.5 px-4 min-w-[140px]">Waktu Lapor</th>
            <th className="py-3.5 px-4 w-28 text-center">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/60">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <tr key={idx} className="animate-pulse">
                <td className="py-4 px-4 text-center">
                  <div className="h-4 w-4 bg-slate-200/60 rounded mx-auto" />
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-slate-200/60" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-24 bg-slate-200/60 rounded" />
                      <div className="h-2.5 w-32 bg-slate-200/40 rounded" />
                    </div>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <div className="h-5 w-20 bg-slate-200/60 rounded" />
                </td>
                <td className="py-4 px-4">
                  <div className="space-y-1">
                    <div className="h-3.5 w-40 bg-slate-200/60 rounded" />
                    <div className="h-3 w-56 bg-slate-200/40 rounded" />
                  </div>
                </td>
                <td className="py-4 px-4">
                  <div className="h-5 w-16 bg-slate-200/60 rounded" />
                </td>
                <td className="py-4 px-4">
                  <div className="h-3.5 w-24 bg-slate-200/60 rounded" />
                </td>
                <td className="py-4 px-4 text-center">
                  <div className="h-7 w-14 bg-slate-200/60 rounded mx-auto" />
                </td>
              </tr>
            ))
          ) : feedbacks.length === 0 ? (
            <tr>
              <td colSpan={7} className="py-12 px-4 text-center">
                <div className="flex flex-col items-center justify-center text-slate-500">
                  <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mb-2">
                    <Inbox size={24} />
                  </div>
                  <p className="text-sm font-semibold text-navy-internity">Belum Ada Masukan</p>
                  <p className="text-xs text-slate-500 mt-0.5 max-w-sm">
                    Tidak ditemukan data masukan atau bug aplikasi sesuai kriteria filter saat ini.
                  </p>
                </div>
              </td>
            </tr>
          ) : (
            feedbacks.map((fb, idx) => {
              const rowNumber = (currentPage - 1) * perPage + idx + 1;
              return (
                <tr key={fb.id} className="hover:bg-slate-50/40 transition-colors">
                  {/* Number */}
                  <td className="py-3.5 px-4 text-center text-slate-500 font-medium">
                    {rowNumber}
                  </td>

                  {/* Reporter */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-teal-internity/10 text-teal-internity font-semibold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                        {fb.user?.avatar ? (
                          <Image
                            src={fb.user.avatar}
                            alt={fb.user.full_name || "User"}
                            width={32}
                            height={32}
                            className="w-full h-full object-cover"
                            unoptimized
                          />
                        ) : (
                          fb.user?.full_name?.charAt(0).toUpperCase() || "U"
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-navy-internity truncate">
                          {fb.user?.full_name || "Pengguna Anonim"}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {fb.user?.email || `@${fb.user?.username || "unknown"}`}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Category & Platform */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-1 items-start">
                      {renderCategoryBadge(fb.category)}
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 font-medium">
                        {fb.client_type === "web" ? (
                          <>
                            <Globe size={10} />
                            Web Browser
                          </>
                        ) : (
                          <>
                            <Smartphone size={10} />
                            Mobile App
                          </>
                        )}
                      </span>
                    </div>
                  </td>

                  {/* Title & Description */}
                  <td className="py-3.5 px-4">
                    <div className="max-w-md">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-semibold text-navy-internity truncate">
                          {fb.title || "Tanpa Judul"}
                        </span>
                        {fb.screenshot && (
                          <span
                            className="text-teal-internity inline-flex items-center shrink-0"
                            title="Memiliki lampiran tangkapan layar"
                          >
                            <Paperclip size={12} />
                          </span>
                        )}
                      </div>
                      <p className="text-slate-500 text-[11px] line-clamp-2 leading-relaxed">
                        {fb.description}
                      </p>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4">{renderStatusBadge(fb.status)}</td>

                  {/* Date */}
                  <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                    {formatDate(fb.created_at)}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDetail(fb)}
                        title="Lihat Detail Masukan"
                      >
                        <Eye size={14} className="text-blue-700" />
                      </Button>

                      {canUpdate && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          onClick={() => onUpdateStatus?.(fb)}
                          title="Perbarui Status Penanganan"
                        >
                          <Edit2 size={13} className="text-amber-500" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
