"use client";

import { useState, useCallback, useEffect } from "react";
import { APP_CONFIG } from "@/config/appConfig";

export interface UseFileUploadOptions {
  maxSizeMB?: number;
  allowedTypes?: readonly string[];
}

export function useFileUpload(options?: UseFileUploadOptions) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const maxSizeInBytes = (options?.maxSizeMB || 10) * 1024 * 1024;
  const allowedTypes = options?.allowedTypes || APP_CONFIG.allowedImageTypes;

  const handleFileChange = useCallback((selectedFile: File | null) => {
    setError(null);

    if (!selectedFile) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (selectedFile.size > maxSizeInBytes) {
      setError(`Ukuran file melebihi batas maksimal ${options?.maxSizeMB || 10}MB`);
      return;
    }

    if (allowedTypes.length > 0 && !(allowedTypes as readonly string[]).includes(selectedFile.type)) {
      setError(`Tipe file tidak didukung (${selectedFile.type})`);
      return;
    }

    setFile(selectedFile);

    if (selectedFile.type.startsWith("image/")) {
      setPreviewUrl((prevUrl) => {
        if (prevUrl) {
          URL.revokeObjectURL(prevUrl);
        }
        return URL.createObjectURL(selectedFile);
      });
    } else {
      setPreviewUrl((prevUrl) => {
        if (prevUrl) {
          URL.revokeObjectURL(prevUrl);
        }
        return null;
      });
    }
  }, [maxSizeInBytes, allowedTypes, options?.maxSizeMB]);

  const clearFile = useCallback(() => {
    setPreviewUrl((prevUrl) => {
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
      }
      return null;
    });
    setFile(null);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  return {
    file,
    previewUrl,
    error,
    handleFileChange,
    clearFile,
    setFile,
    setPreviewUrl,
  };
}
