"use client";

import { useState } from "react";
import { Eye, ExternalLink, Download, FileText, Image as ImageIcon } from "lucide-react";
import FilePreviewModal from "@/components/ui/FilePreviewModal";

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
    return <span className="text-xs text-text-muted italic">Tidak ada berkas</span>;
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
          className={`group relative h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-bg hover:opacity-90 transition-opacity ${className}`}
          title={`Lihat ${safeFileName}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fileUrl} alt={safeFileName} className="h-full w-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center bg-navy/40 opacity-0 group-hover:opacity-100 transition-opacity">
            <Eye size={14} className="text-white" />
          </div>
        </button>
      )}

      {variant === "badge" && (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 rounded bg-bg px-2.5 py-1 text-xs font-mono text-teal border border-border hover:bg-surface hover:text-blue transition-colors ${className}`}
          title={isImage ? "Preview Gambar" : isPdf ? "Buka PDF di Tab Baru" : "Unduh Berkas"}
        >
          {isImage ? (
            <ImageIcon size={13} className="text-teal" />
          ) : isPdf ? (
            <FileText size={13} className="text-blue" />
          ) : (
            <Download size={13} className="text-amber" />
          )}
          <span className="truncate max-w-40">{label || safeFileName}</span>
        </button>
      )}

      {variant === "icon-link" && (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center justify-center h-7 w-7 rounded border border-border text-navy hover:bg-bg hover:text-teal transition-colors ${className}`}
          title={isImage ? `Preview ${safeFileName}` : isPdf ? `Buka PDF ${safeFileName}` : `Unduh ${safeFileName}`}
        >
          {isImage ? (
            <Eye size={13} className="text-blue" />
          ) : isPdf ? (
            <ExternalLink size={13} className="text-teal" />
          ) : (
            <Download size={13} className="text-amber" />
          )}
        </button>
      )}

      {(variant === "button" || (variant === "thumbnail" && !isImage)) && (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-border bg-surface text-navy hover:bg-bg transition-colors ${className}`}
        >
          {isImage ? (
            <>
              <Eye size={13} className="text-blue" />
              <span>{label || "Preview Gambar"}</span>
            </>
          ) : isPdf ? (
            <>
              <ExternalLink size={13} className="text-teal" />
              <span>{label || "Buka PDF"}</span>
            </>
          ) : (
            <>
              <Download size={13} className="text-amber" />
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
