"use client";

import { Documentation } from "@/types";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Edit2, Trash2, ExternalLink } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { getStorageUrl } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import Image from "next/image";
import { useState } from "react";

interface DocumentationTableProps {
  data: Documentation[];
  isLoading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (item: Documentation) => void;
  onDelete: (item: Documentation) => void;
}

export default function DocumentationTable({
  data,
  isLoading,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: DocumentationTableProps) {
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-internity border-t-transparent mb-2"></div>
        <p className="text-xs font-semibold">Memuat data dokumentasi...</p>
      </div>
    );
  }

  const getCategoryBadgeVariant = (category: string) => {
    switch (category) {
      case "Report":
        return "success";
      case "Presentation":
        return "warning";
      case "Event":
        return "info";
      default:
        return "neutral";
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "Report":
        return "Laporan";
      case "Presentation":
        return "Presentasi";
      case "Event":
        return "Kegiatan Khusus";
      case "Activity":
        return "Aktivitas";
      default:
        return category;
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "-";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <>
      <Table>
      <TableHeader className="w-auto">
        <TableRow>
          <TableHead className="w-12 text-center">No</TableHead>
          <TableHead className="w-40">Kategori</TableHead>
          <TableHead className="w-64">Judul</TableHead>
          <TableHead className="w-auto">Deskripsi</TableHead>
          <TableHead className="w-64">Berkas Lampiran</TableHead>
          <TableHead className="w-36">Tanggal Unggah</TableHead>
          <TableHead className="text-center w-28">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-8 text-slate-500 italic text-xs">
              Belum ada berkas dokumentasi terdaftar.
            </TableCell>
          </TableRow>
        ) : (
          data.map((item: Documentation, idx: number) => (
            <TableRow key={item.id}>
              <TableCell className="text-center w-12 font-mono text-xs text-slate-500 font-medium">
                {idx + 1}
              </TableCell>
              <TableCell className="w-40">
                <Badge variant={getCategoryBadgeVariant(item.category)}>
                  {getCategoryLabel(item.category)}
                </Badge>
              </TableCell>
              <TableCell className="font-semibold text-navy-internity text-sm w-64 max-w-xs truncate" title={item.title}>
                {item.title}
              </TableCell>
              <TableCell className="text-slate-500 text-xs w-auto max-w-sm truncate" title={item.description || ""}>
                {item.description || "-"}
              </TableCell>
              <TableCell className="w-64">
                {item.attachment ? (
                  (() => {
                    const url = getStorageUrl(item.attachment.file_path);
                    const isImage = /\.(jpg|jpeg|png)$/i.test(item.attachment.file_path);
                    
                    const LinkContent = (
                      <>
                        <ExternalLink size={12} />
                        <span className="max-w-[150px] truncate" title={item.attachment.file_name}>
                          {item.attachment.file_name}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          ({formatFileSize(item.attachment.file_size)})
                        </span>
                      </>
                    );

                    return isImage ? (
                      <button
                        type="button"
                        onClick={() => setPreviewImageUrl(url)}
                        className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:underline font-mono text-left"
                      >
                        {LinkContent}
                      </button>
                    ) : (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:underline font-mono"
                      >
                        {LinkContent}
                      </a>
                    );
                  })()
                ) : (
                  <span className="text-slate-500 text-xs italic">-</span>
                )}
              </TableCell>
              <TableCell className="w-36 text-xs text-slate-500 font-mono">
                {item.created_at ? new Date(item.created_at).toLocaleDateString("id-ID", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                }) : "-"}
              </TableCell>
              <TableCell className="text-center w-28">
                <div className="flex justify-center items-center gap-2">
                  <PermissionGate canAccess={canUpdate}>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEdit(item)}
                      title="Sunting"
                    >
                      <Edit2 size={13} className="text-amber-500" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      type="button"
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDelete(item)}
                      title="Hapus"
                    >
                      <Trash2 size={13} />
                    </Button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
      </Table>

      {/* Image Preview Modal */}
      <Modal
        isOpen={!!previewImageUrl}
        onClose={() => setPreviewImageUrl(null)}
        title="Lampiran Dokumentasi"
      >
        <div className="flex flex-col items-center justify-center p-4 min-h-[300px]">
          {previewImageUrl ? (
            <div className="relative w-full max-w-2xl aspect-auto min-h-[400px]">
              <Image
                src={previewImageUrl}
                alt="Lampiran"
                fill
                className="object-contain rounded-lg"
              />
            </div>
          ) : (
            <span className="text-sm text-slate-500">Gagal memuat gambar</span>
          )}
        </div>
      </Modal>
    </>
  );
}
