/**
 * Menggabungkan nama-nama class Tailwind secara kondisional.
 * Berguna untuk memodifikasi style berdasarkan state di React.
 */
export function cn(...classes: (string | undefined | null | boolean)[]) {
  return classes.filter(Boolean).join(" ");
}

/**
 * Helper untuk membangun URL file storage publik secara dinamis dari backend.
 */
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
    // Ignore error
  }

  cleanPath = cleanPath.startsWith("/") ? cleanPath.slice(1) : cleanPath;
  const storagePath = cleanPath.startsWith("storage/") ? cleanPath : `storage/${cleanPath}`;

  if (typeof window !== "undefined") {
    return `${window.location.origin}/${storagePath}`;
  }
  
  return `/${storagePath}`;
}

/**
 * Helper terpusat untuk memformat tanggal ke format lokal Indonesia (misal: 12 Jan 2026).
 */
export function formatDate(dateString?: string | null): string {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

/**
 * Helper terpusat untuk memformat tanggal ke format lokal Indonesia lengkap dengan hari (misal: Senin, 12 Jan 2026).
 */
export function formatDateWithDay(dateString?: string | null): string {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

/**
 * Helper untuk memformat Waktu (Jam:Menit) menyesuaikan Timezone lokal.
 */
export function formatTime(dateString?: string | null): string {
  if (!dateString) return "-";
  // Menangani raw time (HH:mm:ss) dari DB tanpa timezone
  if (dateString.match(/^\d{2}:\d{2}:\d{2}$/)) {
    return dateString.substring(0, 5);
  }
  return new Date(dateString).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

/**
 * Helper untuk memformat Tanggal dan Waktu sekaligus.
 */
export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}


/**
 * Alias helper untuk tanggal bergabung pengguna (created_at).
 */
export function formatJoinedDate(dateString?: string | null): string {
  return formatDate(dateString);
}

/**
 * Mendapatkan sapaan berdasarkan waktu lokal saat ini.
 */
export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "Pagi";
  if (hour >= 11 && hour < 15) return "Siang";
  if (hour >= 15 && hour < 18) return "Sore";
  return "Malam";
}

/**
 * Helper terpusat untuk kategorisasi peran pengguna RBAC.
 */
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

/**
 * Helper terpusat penyaring pesan error API dari backend Laravel.
 * Mengisolasi error mentah SQL/500 dan mengembalikan kalimat ramah pengguna.
 */
export function getErrorMessage(err: unknown, fallbackMessage = "Terjadi kesalahan pada sistem."): string {
  if (!err) return fallbackMessage;

  const anyErr = err as {
    name?: string;
    code?: string;
    message?: string;
    response?: {
      data?: {
        errors?: Record<string, string[]>;
        message?: string;
      };
    };
  };

  if (anyErr.name === "CanceledError" || anyErr.code === "ERR_CANCELED") {
    return "";
  }

  const responseData = anyErr.response?.data;

  // 1. Validasi 422 Laravel Response
  if (responseData?.errors && typeof responseData.errors === "object") {
    const firstKey = Object.keys(responseData.errors)[0];
    if (firstKey && Array.isArray(responseData.errors[firstKey]) && responseData.errors[firstKey].length > 0) {
      return responseData.errors[firstKey][0];
    }
  }

  // 2. Message string dari backend
  if (responseData?.message && typeof responseData.message === "string") {
    const msg = responseData.message;
    if (msg.includes("SQLSTATE") || msg.includes("Integrity constraint") || msg.includes("Exception in")) {
      return "Terjadi kendala pada database server. Silakan hubungi administrator.";
    }
    if (msg.toLowerCase() === "unauthenticated.") {
      return "Sesi Anda telah berakhir. Silakan login kembali.";
    }
    if (msg.toLowerCase() === "unauthorized." || msg.toLowerCase() === "this action is unauthorized.") {
      return "Anda tidak memiliki izin untuk melakukan tindakan ini.";
    }
    return msg;
  }

  // 3. Fallback Error Message
  if (anyErr.message && typeof anyErr.message === "string") {
    if (anyErr.message === "Network Error") {
      return "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
    }
    return anyErr.message;
  }

  return fallbackMessage;
}
