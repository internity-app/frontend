import { api } from "@/lib/api";

export interface ExportProgressOptions {
  onStatusChange?: (status: string) => void;
  pollIntervalMs?: number;
  maxPollAttempts?: number;
}

export async function handleAsyncExport(
  initialRes: any,
  options?: ExportProgressOptions
): Promise<string> {
  // Safe check if response is direct Blob
  if (initialRes instanceof Blob) {
    return window.URL.createObjectURL(initialRes);
  }

  const data = initialRes?.data?.data || initialRes?.data || initialRes;
  
  // If download_url already provided
  if (data?.download_url) {
    return data.download_url;
  }

  const batchId = data?.id;

  if (!batchId) {
    throw new Error("Gagal menginisialisasi tugas ekspor di latar belakang.");
  }

  const pollInterval = options?.pollIntervalMs || 2000;
  const maxAttempts = options?.maxPollAttempts || 60;
  let attempts = 0;

  return new Promise((resolve, reject) => {
    const timer = setInterval(async () => {
      attempts++;
      try {
        const res = await api.get(`/v1/exports/${batchId}`);
        const statusData = res?.data?.data || res?.data || res;
        const currentStatus = statusData?.status;

        if (options?.onStatusChange) {
          options.onStatusChange(currentStatus);
        }

        if ((currentStatus === "completed" || currentStatus === "Completed") && statusData?.download_url) {
          clearInterval(timer);
          resolve(statusData.download_url);
        } else if (currentStatus === "failed" || currentStatus === "Failed") {
          clearInterval(timer);
          reject(new Error(statusData?.error_message || "Proses ekspor gagal pada sistem backend."));
        } else if (attempts >= maxAttempts) {
          clearInterval(timer);
          reject(new Error("Waktu tunggu ekspor telah habis (Timeout). Silakan coba lagi."));
        }
      } catch (err) {
        clearInterval(timer);
        reject(err);
      }
    }, pollInterval);
  });
}
