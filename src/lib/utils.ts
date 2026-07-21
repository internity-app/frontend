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
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  const storagePath = cleanPath.startsWith("storage/") ? cleanPath : `storage/${cleanPath}`;

  if (typeof window !== "undefined") {
    return `${window.location.origin}/${storagePath}`;
  }
  
  return `/${storagePath}`;
}
