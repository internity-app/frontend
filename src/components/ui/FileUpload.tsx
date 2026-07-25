"use client";

import React, { useRef } from "react";
import { Upload } from "lucide-react";
import Button from "@/components/ui/Button";

interface FileUploadProps {
  onFileChange: (file: File | null) => void;
  accept?: string;
  label?: string;
  fileName?: string;
}

export default function FileUpload({ onFileChange, accept = ".jpg,.jpeg,.png,.pdf,.doc,.docx", label = "Upload File", fileName }: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5">
      {label && (
        <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">{label}</span>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={(e) => onFileChange(e.target.files?.[0] || null)}
        className="hidden"
      />
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={14} className="mr-1.5" />
          Pilih File
        </Button>
        {fileName && (
          <span className="text-sm text-zinc-500 truncate max-w-[200px]">{fileName}</span>
        )}
      </div>
    </div>
  );
}