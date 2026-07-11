/**
 * Menggabungkan nama-nama class Tailwind secara kondisional.
 * Berguna untuk memodifikasi style berdasarkan state di React.
 */
export function cn(...classes: (string | undefined | null | boolean)[]) {
  return classes.filter(Boolean).join(" ");
}
