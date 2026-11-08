import axios from 'axios';
import type { AxiosResponse } from 'axios';
import type { ApiErrorResponse, DownloadedFile } from '@/types/api';

export const resolveStorageUrl = (path: string | null | undefined): string => {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  const apiOrigin = String(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/api\/?$/, '');
  const relative = path.replace(/^\/+/, '');
  return `${apiOrigin}/${relative.startsWith('storage/') ? '' : 'storage/'}${relative}`;
};

const IMAGE_FILE_PATTERN = /\.(jpe?g|png|webp|gif)(\?.*)?$/i;

/** Berkas dianggap foto bila mime_type berawalan image/, atau (tanpa mime) ekstensi nama/URL-nya gambar. */
export const isImageFile = (file: { file_name?: string | null; file_path?: string | null; mime_type?: string | null }): boolean => {
  if (file.mime_type) return file.mime_type.startsWith('image/');
  return IMAGE_FILE_PATTERN.test(file.file_name || file.file_path || '');
};

export const formatFileSize = (bytes: number | null | undefined): string => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const parseFilename = (response: AxiosResponse<Blob>, fallback: string): string => {
  const header = response.headers['content-disposition'] as string | undefined;
  if (!header) return fallback;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (encoded) return decodeURIComponent(encoded[1]);
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : fallback;
};

/**
 * Saat responseType 'blob', body error JSON ikut menjadi Blob sehingga
 * harus diubah kembali agar `message` backend terbaca.
 */
export const unwrapBlobError = async (error: unknown): Promise<never> => {
  if (axios.isAxiosError(error) && error.response && error.response.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      error.response.data = JSON.parse(text) as ApiErrorResponse;
    } catch {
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
