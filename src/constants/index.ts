export * from "../config/appConfig";

// Dedicated constant for form dropdown / pre-fetch lookup lists
export const MAX_LOOKUP_PAGE_SIZE = 1000;

// ---------------------------------------------------------------------------
// Status Badge Variant Mappings
// ---------------------------------------------------------------------------

export const ATTENDANCE_STATUS_VARIANTS: Record<string, "success" | "warning" | "error" | "info" | "default"> = {
  Present: "success",
  Hadir: "success",
  Late: "warning",
  Terlambat: "warning",
  Leave: "info",
  Izin: "info",
  Sakit: "info",
  Absent: "error",
  Alpha: "error",
  Alpa: "error",
};

export const APPROVAL_STATUS_VARIANTS: Record<string, "success" | "warning" | "error" | "info" | "default"> = {
  Approved: "success",
  Disetujui: "success",
  Verified: "success",
  Signed: "success",
  Issued: "success",
  Active: "success",
  Pending: "warning",
  Menunggu: "warning",
  Draft: "default",
  Rejected: "error",
  Ditolak: "error",
  Revoked: "error",
};

export const PLACEMENT_STATUS_VARIANTS: Record<string, "success" | "warning" | "error" | "info" | "default"> = {
  Ongoing: "info",
  Active: "info",
  Completed: "success",
  Selesai: "success",
  Draft: "default",
  Cancelled: "error",
  Batal: "error",
};

export const CERTIFICATE_STATUS_VARIANTS: Record<string, "success" | "warning" | "error" | "info" | "default"> = {
  Draft: "default",
  Signed: "info",
  Issued: "success",
  Active: "success",
  Revoked: "error",
};

// ---------------------------------------------------------------------------
// Standardized Select Options
// ---------------------------------------------------------------------------

export const GENDER_OPTIONS = [
  { value: "L", label: "Laki-Laki" },
  { value: "P", label: "Perempuan" },
] as const;

export const RELIGION_OPTIONS = [
  { value: "Islam", label: "Islam" },
  { value: "Kristen", label: "Kristen Protestan" },
  { value: "Katolik", label: "Katolik" },
  { value: "Hindu", label: "Hindu" },
  { value: "Buddha", label: "Buddha" },
  { value: "Konghucu", label: "Konghucu" },
] as const;

export const HOLIDAY_POLICY_OPTIONS = [
  { value: "AllHolidays", label: "Semua Hari Libur (Nasional & Kolektif)" },
  { value: "NationalHolidaysOnly", label: "Hanya Libur Nasional" },
  { value: "NoHolidays", label: "Tidak Ada Libur (Tetap Masuk)" },
] as const;

export const FEEDBACK_TARGET_ROLE_OPTIONS = [
  { value: "Company", label: "Industri / DUDI" },
  { value: "Supervisor", label: "Pembimbing Sekolah" },
  { value: "Student", label: "Siswa PKL" },
] as const;

export const QUESTION_TYPE_OPTIONS = [
  { value: "Scale", label: "Skala Likert (1 - 5)" },
  { value: "Essay", label: "Jawaban Teks / Esai" },
  { value: "Options", label: "Pilihan Ganda" },
] as const;
