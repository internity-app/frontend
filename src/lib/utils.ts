export function cn(...classes: (string | undefined | null | boolean)[]) {
  return classes.filter(Boolean).join(" ");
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

  if (typeof window !== "undefined") {
    return `${window.location.origin}/${storagePath}`;
  }
  
  return `/${storagePath}`;
}

export function formatDate(dateString?: string | null): string {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export function formatDateWithDay(dateString?: string | null): string {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("id-ID", {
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
  return new Date(dateString).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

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

export function formatJoinedDate(dateString?: string | null): string {
  return formatDate(dateString);
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "Pagi";
  if (hour >= 11 && hour < 15) return "Siang";
  if (hour >= 15 && hour < 18) return "Sore";
  return "Malam";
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

  if (responseData?.errors && typeof responseData.errors === "object") {
    const firstKey = Object.keys(responseData.errors)[0];
    if (firstKey && Array.isArray(responseData.errors[firstKey]) && responseData.errors[firstKey].length > 0) {
      return responseData.errors[firstKey][0];
    }
  }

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

  if (anyErr.message && typeof anyErr.message === "string") {
    if (anyErr.message === "Network Error") {
      return "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
    }
    return anyErr.message;
  }

  return fallbackMessage;
}
