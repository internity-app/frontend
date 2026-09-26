"use client";
import Image from "next/image";

import { useState } from "react";
import { Eye, ExternalLink, Download, FileText, Image as ImageIcon } from "lucide-react";
import FilePreviewModal from "@/components/ui/FilePreviewModal";
import { cn } from "@/lib/utils";

export interface FileViewerProps {
  fileUrl?: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  variant?: "button" | "badge" | "thumbnail" | "icon-link";
  label?: string;
  className?: string;
}

export function isImageFile(url: string, mime?: string | null): boolean {
  if (mime && mime.toLowerCase().startsWith("image/")) return true;
  const cleanUrl = url.split("?")[0].toLowerCase();
  return /\.(jpg|jpeg|png|webp|gif|svg|bmp)$/.test(cleanUrl);
}

export function isPdfFile(url: string, mime?: string | null): boolean {
  if (mime && mime.toLowerCase() === "application/pdf") return true;
  const cleanUrl = url.split("?")[0].toLowerCase();
  return /\.pdf$/.test(cleanUrl);
}

export default function FileViewer({
  fileUrl,
  fileName = "Berkas",
  mimeType,
  fileSize,
  variant = "button",
  label,
  className = "",
}: FileViewerProps) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  if (!fileUrl) {
    return <span className="text-xs text-slate-500 italic">Tidak ada berkas</span>;
  }

  const safeFileName = fileName || "download_file";
  const isImage = isImageFile(fileUrl, mimeType);
  const isPdf = isPdfFile(fileUrl, mimeType);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isImage) {
      setIsPreviewOpen(true);
    } else if (isPdf) {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
    } else {
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = safeFileName;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <>
      {variant === "thumbnail" && isImage && (
        <button
          type="button"
          onClick={handleClick}
          className={cn("group relative h-10 w-10 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-50 hover:opacity-90 transition-opacity", className)}
          title={`Lihat ${safeFileName}`}
        >
          <Image fill unoptimized src={fileUrl} alt={safeFileName} className="object-cover" />
          <div className="absolute inset-0 flex items-center justify-center bg-navy-internity/40 opacity-0 group-hover:opacity-100 transition-opacity">
            <Eye size={14} className="text-white" />
          </div>
        </button>
      )}

      {variant === "badge" && (
        <button
          type="button"
          onClick={handleClick}
          className={cn("inline-flex items-center gap-1.5 rounded bg-slate-50 px-2.5 py-1 text-xs font-mono text-teal-internity border border-slate-200 hover:bg-white hover:text-blue-700 transition-colors", className)}
          title={isImage ? "Preview Gambar" : isPdf ? "Buka PDF di Tab Baru" : "Unduh Berkas"}
        >
          {isImage ? (
            <ImageIcon size={13} className="text-teal-internity" />
          ) : isPdf ? (
            <FileText size={13} className="text-blue-700" />
          ) : (
            <Download size={13} className="text-amber-500" />
          )}
          <span className="truncate max-w-40">{label || safeFileName}</span>
        </button>
      )}

      {variant === "icon-link" && (
        <button
          type="button"
          onClick={handleClick}
          className={cn("inline-flex items-center justify-center h-7 w-7 rounded border border-slate-200 text-navy-internity hover:bg-slate-50 hover:text-teal-internity transition-colors", className)}
          title={isImage ? `Preview ${safeFileName}` : isPdf ? `Buka PDF ${safeFileName}` : `Unduh ${safeFileName}`}
        >
          {isImage ? (
            <Eye size={13} className="text-blue-700" />
          ) : isPdf ? (
            <ExternalLink size={13} className="text-teal-internity" />
          ) : (
            <Download size={13} className="text-amber-500" />
          )}
        </button>
      )}

      {(variant === "button" || (variant === "thumbnail" && !isImage)) && (
        <button
          type="button"
          onClick={handleClick}
          className={cn("inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-slate-200 bg-white text-navy-internity hover:bg-slate-50 transition-colors", className)}
        >
          {isImage ? (
            <>
              <Eye size={13} className="text-blue-700" />
              <span>{label || "Preview Gambar"}</span>
            </>
          ) : isPdf ? (
            <>
              <ExternalLink size={13} className="text-teal-internity" />
              <span>{label || "Buka PDF"}</span>
            </>
          ) : (
            <>
              <Download size={13} className="text-amber-500" />
              <span>{label || "Unduh Berkas"}</span>
            </>
          )}
        </button>
      )}

      {/* Image Preview Modal */}
      {isImage && (
        <FilePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          fileUrl={fileUrl}
          fileName={safeFileName}
          fileSize={fileSize}
        />
      )}
    </>
  );
}

