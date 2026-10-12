import axios from 'axios';
import type { AxiosResponse } from 'axios';
import type { ApiErrorResponse, DownloadedFile } from '@/types/api';

export const parseFilename = (response: AxiosResponse<Blob>, fallback: string): string => {
  const header = response.headers['content-disposition'] as string | undefined;
  if (!header) return fallback;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (encoded) return decodeURIComponent(encoded[1]);
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : fallback;
};

// Saat responseType 'blob', body error JSON ikut menjadi Blob; ubah kembali agar `message` backend terbaca.
export const unwrapBlobError = async (error: unknown): Promise<never> => {
  if (axios.isAxiosError(error) && error.response && error.response.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      error.response.data = JSON.parse(text) as ApiErrorResponse;
    } catch {
      // body bukan JSON, biarkan apa adanya
    }
  }
  throw error;
};

export const toDownloadedFile = (response: AxiosResponse<Blob>, fallback: string): DownloadedFile => ({
  blob: response.data,
  filename: parseFilename(response, fallback),
});

export const saveDownloadedFile = ({ blob, filename }: DownloadedFile) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
