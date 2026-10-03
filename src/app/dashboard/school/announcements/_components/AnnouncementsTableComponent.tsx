"use client";

import Image from "next/image";
import { Announcement, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import { Edit2, Eye, Trash2, Megaphone, Calendar, FileText, Info, Briefcase } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { getStorageUrl } from "@/lib/utils";

interface AnnouncementsTableComponentProps {
  announcements: Announcement[];
  isLoading?: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  currentPage?: number;
  perPage?: number;
  onEdit: (item: Announcement) => void;
  onDelete: (id: number | string) => void;
  onDetail: (item: Announcement) => void;
  error?: AxiosError<ApiErrorResponse> | null;
}

export function AnnouncementsTableComponent({
  announcements,
  isLoading = false,
  canUpdate,
  canDelete,
  currentPage = 1,
  perPage = 10,
  onEdit,
  onDelete,
  onDetail,
  error,
}: AnnouncementsTableComponentProps) {
  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-internity border-t-transparent mb-2"></div>
        <p className="text-xs font-semibold">Memuat data pengumuman...</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="text-center w-12">No</TableHead>
          <TableHead className="w-auto">Judul & Tipe</TableHead>
          <TableHead className="w-auto">Penulis / Creator</TableHead>
          <TableHead className="w-auto">Target Sasaran</TableHead>
          <TableHead className="w-auto">Tanggal Terbit</TableHead>
          <TableHead className="text-center">Lampiran</TableHead>
          <TableHead className="text-center w-28">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {error ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-8 text-red-600 text-xs font-medium">
              {error.response?.data?.message || error.message || "Gagal memuat data."}
            </TableCell>
          </TableRow>
        ) : announcements.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="py-16 text-center text-slate-500 italic">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Info size={28} className="text-slate-500/60" />
                <span>Belum ada pengumuman yang diterbitkan.</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          announcements.map((item, index) => {
            const rowNumber = index + 1 + (currentPage - 1) * perPage;
            const isVacancy = (item.type || "").toLowerCase() === "vacancy" || item.title.toUpperCase().includes("LOWONGAN");
            const authorName = item.creator?.full_name || "Sekolah";

            let targetText = "Semua Jurusan";
            if (item.majors && item.majors.length > 0) {
              targetText = item.majors.map((m) => m.name).join(", ");
            } else if (item.target_type === "specific_majors") {
              targetText = "Jurusan Spesifik";
            }

            const publishDate = item.published_at
              ? new Date(item.published_at).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "Draf";

            const hasAttachment = Boolean(item.attachment);

            return (
              <TableRow key={item.id}>
                <TableCell className="text-center w-12 font-mono text-xs text-slate-500 font-medium">
                  {rowNumber}
                </TableCell>

                <TableCell className="font-bold text-navy-internity">
                  <div className="flex items-center gap-2">
                    <Megaphone size={16} className="text-teal-internity shrink-0" />
                    <div className="space-y-0.5">
                      <span className="text-xs text-navy-internity font-bold">{item.title}</span>
                      <div>
                        <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                          isVacancy
                            ? "bg-blue-700/5 text-blue-700 border-blue-700/20"
                            : "bg-amber-500/5 text-amber-500 border-amber-500/20"
                        }`}>
                          {isVacancy ? <Briefcase size={14} /> : <Megaphone size={14} />}
                          {isVacancy ? "Lowongan" : "Pengumuman"}
                        </span>
                      </div>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="text-xs font-semibold text-navy-internity">
                  <div className="flex items-center gap-2">
                    {item.creator?.avatar ? (
                      <Image width={24} height={24} unoptimized
                        src={getStorageUrl(item.creator.avatar)}
                        alt={authorName}
                        className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-teal-internity/10 text-teal-internity flex items-center justify-center text-[10px] font-bold shrink-0">
                        {authorName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-navy-internity truncate">{authorName}</div>
                      {item.creator?.role_name && (
                        <div className="text-[10px] font-mono text-slate-500 font-normal">
                          {item.creator.role_name}
                        </div>
                      )}
                    </div>
                  </div>
                </TableCell>

                <TableCell className="text-xs text-slate-500 max-w-xs truncate">
                  <span className="truncate">{targetText}</span>
                </TableCell>

                <TableCell className="text-xs font-mono text-slate-500">
                  <span className="flex items-center gap-1">
                    <Calendar size={13} className="text-slate-500" />
                    {publishDate}
                  </span>
                </TableCell>

                <TableCell className="text-center text-xs font-semibold">
                  {hasAttachment ? (
                    <span className="inline-flex items-center gap-1 text-teal-internity bg-teal-internity/10 px-2 py-0.5 rounded font-mono">
                      <FileText size={13} />
                      Ada Lampiran
                    </span>
                  ) : (
                    <span className="text-slate-500">-</span>
                  )}
                </TableCell>

                <TableCell className="text-center">
                  <div className="flex justify-center items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDetail(item)}
                      title="Lihat Detail"
                    >
                      <Eye size={14} className="text-blue-700" />
                    </Button>

                    <PermissionGate canAccess={canUpdate}>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => onEdit(item)}
                        title="Edit Pengumuman"
                      >
                        <Edit2 size={13} className="text-amber-500" />
                      </Button>
                    </PermissionGate>

                    <PermissionGate canAccess={canDelete}>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDelete(item.id)}
                        title="Hapus Pengumuman"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </PermissionGate>
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
