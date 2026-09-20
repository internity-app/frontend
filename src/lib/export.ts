import { exportsService } from "@/services/system/exportsService";
import { ExportResponse } from "@/types";
import { getStorageUrl } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { AxiosResponse, AxiosResponseHeaders, RawAxiosResponseHeaders } from "axios";

export interface AsyncExportJobOptions {
  triggerExport: () => Promise<AxiosResponse<ExportResponse>>;
  pollIntervalMs?: number;
  timeoutMs?: number;
  successMessage?: string;
  defaultFilename?: string;
}

export interface SyncExportJobOptions {
  triggerExport: () => Promise<AxiosResponse<Blob>>;
  defaultFilename?: string;
  successMessage?: string;
  action?: "download" | "preview";
}

/**
 * Robustly parses filename from Content-Disposition header conforming to RFC 6266 and RFC 5987.
 */
function getFilenameFromContentDisposition(
  contentDisposition?: string | null,
  fallback = "export-file"
): string {
  if (!contentDisposition) return fallback;

  // 1. Try RFC 5987 UTF-8 encoded filename (filename*=UTF-8''...)
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;\r\n]+)/i);
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }

  // 2. Try standard quoted or unquoted filename (filename="foo.xlsx" or filename=foo.xlsx)
  const standardMatch = contentDisposition.match(/filename="?([^";\r\n]+)"?/i);
  if (standardMatch && standardMatch[1]) {
    return standardMatch[1].trim();
  }

  return fallback;
}

export async function handleAsyncExport(options: AsyncExportJobOptions): Promise<void> {
  const {
    triggerExport,
    pollIntervalMs = 1500,
    timeoutMs = 60000,
    successMessage,
    defaultFilename = "export-file",
  } = options;

  toast.info("Proses ekspor sedang berjalan di latar belakang. Silakan tunggu...", "Memproses");

  const res = await triggerExport();
  const rawData = res.data;

  const batchId = rawData?.id || rawData?.data?.id;

  if (!batchId) {
    console.error("Export response payload:", res);
    throw new Error("Gagal memulai proses ekspor: Batch ID tidak ditemukan dari server.");
  }

  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));

    const statusRes = await exportsService.getExportStatus(batchId);
    
    const statusData = statusRes.data?.status ? statusRes.data : statusRes.data?.data || statusRes.data;

    if (statusData && statusData.status === "completed" && (statusData.download_url || statusData.file_path)) {
      const rawPath = statusData.download_url || (statusData.file_path ? `/storage/${statusData.file_path}` : "");
      if (!rawPath) return;

      const downloadUrl = getStorageUrl(rawPath);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.target = "_blank";
      link.setAttribute("download", statusData.file_name || defaultFilename);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success(successMessage || "Berkas berhasil diekspor dan siap diunduh.", "Ekspor Selesai");
      return;
    }

    if (statusData && statusData.status === "failed") {
      throw new Error(statusData.error_message || "Proses ekspor gagal di server.");
    }
  }

  throw new Error("Waktu proses ekspor habis (timeout). Silakan coba beberapa saat lagi.");
}

export async function handleSyncExport(options: SyncExportJobOptions): Promise<void> {
  const { triggerExport, defaultFilename = "export-file", successMessage, action = "download" } = options;

  toast.info("Sedang menyiapkan berkas. Silakan tunggu...", "Memproses");

  let res;
  try {
    res = await triggerExport();
  } catch (err: unknown) {
    const axiosErr = err as { response?: { data?: unknown } };
    if (axiosErr.response?.data instanceof Blob) {
      try {
        const text = await axiosErr.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object" && "message" in parsed && typeof parsed.message === "string") {
          throw new Error(parsed.message);
        }
      } catch (e) {
        if ((e as Error).message && (e as Error).message !== "Unexpected end of JSON input") {
          throw e;
        }
      }
    }
    throw err;
  }
  
  const blobData = res.data;

  if (!(blobData instanceof Blob)) {
    console.error("Expected Blob, but got:", blobData);
    throw new Error("Format respons tidak valid. Gagal mengunduh berkas.");
  }

  const headers = res.headers as AxiosResponseHeaders | RawAxiosResponseHeaders | undefined;
  const contentDisposition = headers ? (headers["content-disposition"] as string | undefined) : undefined;
  const filename = getFilenameFromContentDisposition(contentDisposition, defaultFilename);

  const url = window.URL.createObjectURL(blobData);

  if (action === "preview" && (blobData.type.includes("pdf") || filename.toLowerCase().endsWith(".pdf"))) {
    window.open(url, "_blank");
    // Revoke after preview tab has had ample time to load
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 60000);
    return;
  }

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();

  // Delay revocation to ensure browser download stream has initiated
  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);

  if (successMessage) {
    toast.success(successMessage, "Unduh Berhasil");
  }
}

/**
 * Helper to download any storage file via clean blob anchor download.
 */
export async function downloadFileFromUrl(fileUrl: string, fileName?: string): Promise<void> {
  const safeUrl = getStorageUrl(fileUrl);
  try {
    const response = await fetch(safeUrl);
    if (!response.ok) throw new Error("Gagal mengambil berkas");
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    if (fileName) link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 1000);
  } catch {
    // Fallback to opening storage URL directly
    window.open(safeUrl, "_blank");
  }
}
