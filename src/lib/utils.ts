import { ToastType } from "./toast";

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getStorageUrl(path?: string | null): string {
  if (!path) return "";
  
  let cleanPath = path;

  try {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      const url = new URL(path);
      if (url.pathname.includes("/storage/")) {
        const storageIndex = url.pathname.indexOf("/storage/");
        cleanPath = url.pathname.substring(storageIndex);
      } else {
        return path;
      }
    }
  } catch {
  }

  cleanPath = cleanPath.startsWith("/") ? cleanPath.slice(1) : cleanPath;
  const storagePath = cleanPath.startsWith("storage/") ? cleanPath : `storage/${cleanPath}`;

  return `/${storagePath}`;
}

export function parseLaravelDate(dateString: string): Date {
  if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(dateString.trim())) {
    return new Date(dateString.trim().replace(' ', 'T') + 'Z');
  }
  return new Date(dateString);
}

export function formatDate(dateString?: string | null): string {
  if (!dateString) return "-";
  return parseLaravelDate(dateString).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export function formatDateWithDay(dateString?: string | null): string {
  if (!dateString) return "-";
  return parseLaravelDate(dateString).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export function formatTime(dateString?: string | null): string {
  if (!dateString) return "-";
  if (dateString.match(/^\d{2}:\d{2}:\d{2}$/)) {
    return dateString.substring(0, 5);
  }
  return parseLaravelDate(dateString).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return "-";
  return parseLaravelDate(dateString).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function getRoleCategory(roleName: string): string {
  const name = roleName.toLowerCase();
  if (name === "siswa") return "siswa";
  if (["kepala sekolah", "kepsek", "hubin", "kaprog", "kaprog/kaprodi", "wali kelas", "pembimbing sekolah"].includes(name)) {
    return "sekolah";
  }
  if (["admin perusahaan", "pembimbing lapangan", "pembimbing perusahaan"].includes(name)) {
    return "perusahaan";
  }
  if (name === "orang tua" || name === "orangtua") {
    return "orang_tua";
  }
  return name;
}

export interface ResolvedErrorInfo {
  title: string;
  message: string;
  type: ToastType;
  statusCode?: number;
  isTechnical: boolean;
  shouldToast: boolean;
}

export function isTechnicalError(message: string): boolean {
  if (!message || typeof message !== "string") return false;

  const technicalPatterns = [
    /SQLSTATE/i,
    /QueryException/i,
    /PDOException/i,
    /Integrity constraint violation/i,
    /foreign key constraint/i,
    /duplicate key/i,
    /UNIQUE constraint/i,
    /syntax error or access violation/i,
    /Table .* doesn't exist/i,
    /Relation .* does not exist/i,
    /Column .* cannot be null/i,
    /Unknown column/i,
    /database connection/i,
    /Connection refused/i,
    /Deadlock found/i,
    /Lock wait timeout/i,
    /Fatal error:/i,
    /Parse error:/i,
    /TypeError:/i,
    /ErrorException:/i,
    /Unhandled exception:/i,
    /Call to undefined (method|function)/i,
    /Call to a member function/i,
    /Class .* not found/i,
    /Interface .* not found/i,
    /Undefined (variable|array key|property|offset|index):/i,
    /Stack trace:/i,
    /Maximum execution time/i,
    /Allowed memory size/i,
    /\.php(:\d+|\(\d+\))/i,
    /at App\\/i,
    /at Illuminate\\/i,
    /at Symfony\\/i,
    /at Vendor\\/i,
    /vendor\//i,
    /app\/Http\//i,
    /app\/Services\//i,
    /BFF Proxy Error/i,
    /fetch failed/i,
    /ECONNREFUSED/i,
    /ETIMEDOUT/i,
    /ENOTFOUND/i,
    /<html/i,
    /<!DOCTYPE/i,
  ];

  return technicalPatterns.some((pattern) => pattern.test(message));
}

export function resolveApiError(
  err: unknown,
  options?: { isLogin?: boolean; fallbackMessage?: string }
): ResolvedErrorInfo {
  const fallback = options?.fallbackMessage || "Terjadi kesalahan pada sistem.";
  const isLogin = options?.isLogin ?? false;

  if (!err) {
    return {
      title: "Terjadi Kesalahan",
      message: fallback,
      type: "error",
      isTechnical: false,
      shouldToast: true,
    };
  }

  const errorObj = err as {
    name?: string;
    code?: string;
    message?: string;
    response?: {
      status?: number;
      data?: {
        status?: string;
        message?: string;
        errorMessage?: string;
        errors?: Record<string, string[]>;
      } | string;
    };
  };

  // Canceled request should not show toast
  if (errorObj.name === "CanceledError" || errorObj.code === "ERR_CANCELED") {
    return {
      title: "",
      message: "",
      type: "info",
      isTechnical: false,
      shouldToast: false,
    };
  }

  const statusCode = errorObj.response?.status;
  const rawData = errorObj.response?.data;
  const isDataObj = typeof rawData === "object" && rawData !== null;
  const dataObj = isDataObj ? (rawData as { message?: string; errors?: Record<string, string[]> }) : undefined;

  let rawMessage = dataObj?.message;
  if (!rawMessage && typeof rawData === "string" && !rawData.trim().startsWith("<")) {
    rawMessage = rawData;
  }

  // Check validation errors first (HTTP 422)
  if (statusCode === 422) {
    if (dataObj?.errors && typeof dataObj.errors === "object") {
      const keys = Object.keys(dataObj.errors);
      if (keys.length > 0) {
        const firstField = keys[0];
        const fieldErrors = dataObj.errors[firstField];
        if (Array.isArray(fieldErrors) && fieldErrors.length > 0 && typeof fieldErrors[0] === "string") {
          return {
            title: "Validasi Gagal",
            message: fieldErrors[0],
            type: "warning",
            statusCode,
            isTechnical: false,
            shouldToast: true,
          };
        }
      }
    }

    if (rawMessage && typeof rawMessage === "string" && !isTechnicalError(rawMessage)) {
      const isGenericLaravelValidation =
        rawMessage.toLowerCase() === "the given data was invalid." ||
        rawMessage.toLowerCase() === "validation error";
      const displayMsg = isGenericLaravelValidation
        ? "Data yang dimasukkan tidak valid. Silakan periksa kembali."
        : rawMessage;

      return {
        title: "Validasi Gagal",
        message: displayMsg,
        type: "warning",
        statusCode,
        isTechnical: false,
        shouldToast: true,
      };
    }

    return {
      title: "Validasi Gagal",
      message: "Data yang dimasukkan tidak valid. Silakan periksa kembali formulir Anda.",
      type: "warning",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Check HTTP 401
  if (statusCode === 401) {
    if (isLogin) {
      if (
        typeof rawMessage === "string" &&
        rawMessage.trim().length > 0 &&
        !isTechnicalError(rawMessage) &&
        rawMessage.toLowerCase() !== "unauthenticated."
      ) {
        return {
          title: "Autentikasi Gagal",
          message: rawMessage,
          type: "warning",
          statusCode,
          isTechnical: false,
          shouldToast: true,
        };
      }

      return {
        title: "Autentikasi Gagal",
        message: "Email atau kata sandi yang Anda masukkan salah.",
        type: "warning",
        statusCode,
        isTechnical: false,
        shouldToast: true,
      };
    }

    return {
      title: "Sesi Berakhir",
      message: "Sesi Anda telah berakhir. Silakan login kembali.",
      type: "warning",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Check HTTP 403
  if (statusCode === 403) {
    if (
      typeof rawMessage === "string" &&
      rawMessage.trim().length > 0 &&
      !isTechnicalError(rawMessage) &&
      rawMessage.toLowerCase() !== "unauthorized." &&
      rawMessage.toLowerCase() !== "this action is unauthorized."
    ) {
      return {
        title: "Akses Ditolak",
        message: rawMessage,
        type: "warning",
        statusCode,
        isTechnical: false,
        shouldToast: true,
      };
    }

    return {
      title: "Akses Ditolak",
      message: "Anda tidak memiliki izin untuk melakukan tindakan ini.",
      type: "warning",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Check HTTP 404
  if (statusCode === 404) {
    if (
      typeof rawMessage === "string" &&
      rawMessage.trim().length > 0 &&
      !isTechnicalError(rawMessage) &&
      !rawMessage.toLowerCase().includes("not found")
    ) {
      return {
        title: "Tidak Ditemukan",
        message: rawMessage,
        type: "warning",
        statusCode,
        isTechnical: false,
        shouldToast: true,
      };
    }

    return {
      title: "Tidak Ditemukan",
      message: "Data yang diminta tidak ditemukan.",
      type: "warning",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Check HTTP 413
  if (statusCode === 413) {
    return {
      title: "Ukuran Berkas Terlalu Besar",
      message: "Ukuran berkas yang diunggah melebihi batas maksimum yang diizinkan.",
      type: "warning",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Check HTTP 419
  if (statusCode === 419) {
    return {
      title: "Sesi Kedaluwarsa",
      message: "Sesi halaman telah kedaluwarsa. Silakan muat ulang halaman.",
      type: "warning",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Check HTTP 429
  if (statusCode === 429) {
    return {
      title: "Terlalu Banyak Permintaan",
      message: "Terlalu banyak permintaan. Silakan tunggu beberapa saat lagi.",
      type: "warning",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Check HTTP 502, 503, 504 (Gateway / Proxy / Service Unavailable)
  if (statusCode === 502 || statusCode === 503 || statusCode === 504) {
    return {
      title: "Layanan Tidak Tersedia",
      message: "Layanan server sementara tidak dapat dihubungi. Silakan coba beberapa saat lagi.",
      type: "error",
      statusCode,
      isTechnical: true,
      shouldToast: true,
    };
  }

  // Check HTTP 500 (Internal Server Error)
  if (statusCode === 500) {
    return {
      title: "Terjadi Kesalahan",
      message: "Terjadi kendala pada server. Silakan coba beberapa saat lagi atau hubungi administrator.",
      type: "error",
      statusCode,
      isTechnical: true,
      shouldToast: true,
    };
  }

  // If there's an explicit raw message from server (e.g. 400 Bad Request or custom business error)
  if (rawMessage && typeof rawMessage === "string") {
    if (isTechnicalError(rawMessage)) {
      return {
        title: "Terjadi Kesalahan",
        message: "Terjadi kendala teknis pada sistem. Silakan coba beberapa saat lagi.",
        type: "error",
        statusCode,
        isTechnical: true,
        shouldToast: true,
      };
    }

    return {
      title: statusCode && statusCode < 500 ? "Pemberitahuan" : "Terjadi Kesalahan",
      message: rawMessage,
      type: statusCode && statusCode < 500 ? "warning" : "error",
      statusCode,
      isTechnical: false,
      shouldToast: true,
    };
  }

  // Network Error / Offline (no response received)
  if (!errorObj.response) {
    if (errorObj.code === "ECONNABORTED" || errorObj.message?.toLowerCase().includes("timeout")) {
      return {
        title: "Waktu Permintaan Habis",
        message: "Permintaan memakan waktu terlalu lama. Periksa koneksi internet Anda dan coba lagi.",
        type: "error",
        isTechnical: false,
        shouldToast: true,
      };
    }

    if (errorObj.message === "Network Error" || errorObj.code === "ERR_NETWORK") {
      return {
        title: "Koneksi Terputus",
        message: "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
        type: "error",
        isTechnical: false,
        shouldToast: true,
      };
    }
  }

  return {
    title: "Terjadi Kesalahan",
    message: fallback,
    type: "error",
    statusCode,
    isTechnical: false,
    shouldToast: true,
  };
}

export function getErrorMessage(err: unknown, fallbackMessage = "Terjadi kesalahan pada sistem."): string {
  const resolved = resolveApiError(err, { fallbackMessage });
  return resolved.message || fallbackMessage;
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

