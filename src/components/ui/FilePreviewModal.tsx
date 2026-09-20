"use client";
import Image from "next/image";

import { useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Download, FileText } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";

interface FilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string;
  fileName?: string;
  fileSize?: number | null;
}

export default function FilePreviewModal({
  isOpen,
  onClose,
  fileUrl,
  fileName = "Preview Gambar",
  fileSize,
}: FilePreviewModalProps) {
  const [scale, setScale] = useState<number>(1);

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.25, 0.5));
  const handleResetZoom = () => setScale(1);

  const formatSize = (bytes?: number | null) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={fileName} size="lg">
      <div className="space-y-4">
        {/* Controls Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <FileText size={14} className="text-teal-internity" />
            <span className="font-mono text-navy-internity truncate max-w-xs">{fileName}</span>
            {fileSize ? <span>({formatSize(fileSize)})</span> : null}
          </div>

          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon-sm" onClick={handleZoomOut} title="Perkecil">
              <ZoomOut size={14} />
            </Button>
            <span className="font-mono text-xs text-navy-internity w-12 text-center">
              {Math.round(scale * 100)}%
            </span>
            <Button variant="outline" size="icon-sm" onClick={handleZoomIn} title="Perbesar">
              <ZoomIn size={14} />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={handleResetZoom} title="Reset Scale">
              <RotateCcw size={14} />
            </Button>
            <a
              href={fileUrl}
              download={fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center h-8 px-2.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-navy-internity hover:bg-slate-50 transition-colors"
              title="Unduh Berkas"
            >
              <Download size={14} className="mr-1 text-teal-internity" />
              Unduh
            </a>
          </div>
        </div>

        {/* Image Display Area */}
          <div className="relative w-full min-h-75 max-h-[70vh] overflow-auto rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-4">
                    <Image fill unoptimized
              src={fileUrl}
              alt={fileName}
              style={{ transform: `scale(${scale})`, transition: "transform 0.15s ease-out" }}
              className="max-h-[60vh] object-contain shadow-sm cursor-grab active:cursor-grabbing origin-center"
            />
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2">
          <Button variant="teal-internity" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}

