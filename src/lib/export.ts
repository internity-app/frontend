import { systemService } from "@/services/systemService";
import { toast } from "@/lib/toast";

export interface ExportJobOptions {
  /** Function returning the initial export trigger request promise */
  triggerExport: () => Promise<unknown>;
  /** Polling interval in ms (default: 1500ms) */
  pollIntervalMs?: number;
  /** Timeout limit in ms (default: 60000ms = 60s) */
  timeoutMs?: number;
  /** Custom success toast message */
  successMessage?: string;
}

/**
 * Handles asynchronous background export job execution and status polling.
 * 1. Calls triggerExport() to start the export job in Laravel Queue.
 * 2. Extracts batch ID from HTTP 202 response.
 * 3. Polls GET /v1/system/exports/{id} until status is 'completed' or 'failed'.
 * 4. Triggers automatic browser file download once ready.
 */
export async function handleAsyncExport(options: ExportJobOptions): Promise<void> {
  const {
    triggerExport,
    pollIntervalMs = 1500,
    timeoutMs = 60000,
    successMessage = "Berkas rekapitulasi berhasil diunduh.",
  } = options;

  // 1. Trigger export job
  const res = await triggerExport();

  let rawData = (res as Record<string, unknown>)?.data ?? res;

  // Fallback if rawData is a Blob (due to legacy header config)
  if (rawData instanceof Blob) {
    try {
      const text = await rawData.text();
      rawData = JSON.parse(text);
    } catch {
      // ignore
    }
  }

  const typedRawData = rawData as Record<string, unknown> | undefined;
  const typedRawDataData = typedRawData?.data as Record<string, unknown> | undefined;
  const typedRawDataDataData = typedRawDataData?.data as Record<string, unknown> | undefined;

  // Extract batch ID across any envelope format
  const batchId =
    typedRawData?.id ??
    typedRawDataData?.id ??
    typedRawDataDataData?.id;

  if (!batchId) {
    console.error("Export response payload:", res);
    throw new Error("Gagal memulai proses ekspor: Batch ID tidak ditemukan dari server.");
  }

  const validBatchId = batchId as string | number;

  // 2. Poll export status
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));

    const statusRes = await systemService.getExportStatus(validBatchId);
    const statusData = (statusRes.data as Record<string, unknown>)?.data || statusRes.data;

    const status = (statusData as Record<string, unknown>)?.status;
    const downloadUrl = (statusData as Record<string, unknown>)?.download_url as string | undefined;
    const errorMessage = (statusData as Record<string, unknown>)?.error_message as string | undefined;

    if (status === "completed" && downloadUrl) {
      // 3. Trigger browser file download
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.target = "_blank";
      link.setAttribute("download", "");
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success(successMessage);
      return;
    }

    if (status === "failed") {
      throw new Error(errorMessage || "Proses ekspor gagal di server.");
    }
  }

  throw new Error("Waktu proses ekspor habis (timeout). Silakan coba beberapa saat lagi.");
}
