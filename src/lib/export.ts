import { systemService } from "@/services/systemService";
import { toast } from "@/lib/toast";
import { ExportResponse } from "@/types";
import { AxiosResponse, AxiosResponseHeaders, RawAxiosResponseHeaders } from "axios";

export interface AsyncExportJobOptions {
  triggerExport: () => Promise<AxiosResponse<ExportResponse>>;
  pollIntervalMs?: number;
  timeoutMs?: number;
}

export interface SyncExportJobOptions {
  triggerExport: () => Promise<AxiosResponse<Blob>>;
  defaultFilename?: string;
  successMessage?: string;
}

export async function handleAsyncExport(options: AsyncExportJobOptions): Promise<void> {
  const {
    triggerExport,
    pollIntervalMs = 1500,
    timeoutMs = 60000,
  } = options;

  const res = await triggerExport();
  const rawData = res.data;
  const initialMessage = rawData.message || "Proses ekspor sedang berjalan di latar belakang.";

  const batchId = rawData?.id || rawData?.data?.id;

  if (!batchId) {
    console.error("Export response payload:", res);
    throw new Error("Gagal memulai proses ekspor: Batch ID tidak ditemukan dari server.");
  }

  if (initialMessage) {
    toast.success(initialMessage);
  }

  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));

    const statusRes = await systemService.getExportStatus(batchId);
    
    const statusData = statusRes.data?.status ? statusRes.data : statusRes.data?.data || statusRes.data;
    const pollingMessage = statusRes.data?.message;

    if (statusData && statusData.status === "completed" && statusData.download_url) {
      const link = document.createElement("a");
      link.href = statusData.download_url;
      link.target = "_blank";
      link.setAttribute("download", "");
      document.body.appendChild(link);
      link.click();
      link.remove();

      if (pollingMessage) {
        toast.success(pollingMessage);
      } else {
         toast.success("Berkas berhasil diekspor.");
      }
      return;
    }

    if (statusData && statusData.status === "failed") {
      throw new Error(statusData.error_message || "Proses ekspor gagal di server.");
    }
  }

  throw new Error("Waktu proses ekspor habis (timeout). Silakan coba beberapa saat lagi.");
}

export async function handleSyncExport(options: SyncExportJobOptions): Promise<void> {
  const { triggerExport, defaultFilename = "export-file", successMessage = "Berkas berhasil diunduh." } = options;

  let res;
  try {
    res = await triggerExport();
  } catch (err: unknown) {
    const axiosErr = err as { response?: { data?: unknown } };
    if (axiosErr.response?.data instanceof Blob) {
      try {
        const text = await axiosErr.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) {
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

  const url = window.URL.createObjectURL(blobData);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";

  const headers = res.headers as AxiosResponseHeaders | RawAxiosResponseHeaders | undefined;
  const contentDisposition = headers ? (headers['content-disposition'] as string | undefined) : undefined;
  const filename = contentDisposition?.split("filename=")[1]?.replace(/"/g, "") || defaultFilename;
  
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
  
  toast.success(successMessage);
}
