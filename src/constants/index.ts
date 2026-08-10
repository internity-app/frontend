export * from "../config/appConfig";
export * from "./queryKeys";

// ---------------------------------------------------------------------------
// Standardized Select Options
// ---------------------------------------------------------------------------

export const GENDER_OPTIONS = [
  { value: "L", label: "Laki-Laki" },
  { value: "P", label: "Perempuan" },
] as const;

export const HOLIDAY_POLICY_OPTIONS = [
  { value: "AllHolidays", label: "Semua Hari Libur (Nasional & Kolektif)" },
  { value: "NationalHolidaysOnly", label: "Hanya Libur Nasional" },
  { value: "NoHolidays", label: "Tidak Ada Libur (Tetap Masuk)" },
] as const;

export const FEEDBACK_TARGET_ROLE_OPTIONS = [
  { value: "Student", label: "Siswa Magang" },
  { value: "CompanySupervisor", label: "Pembimbing Industri / DUDI" },
  { value: "SchoolSupervisor", label: "Pembimbing Sekolah" },
] as const;

export const QUESTION_TYPE_OPTIONS = [
  { value: "Scale", label: "Skala Likert (1 - 5)" },
  { value: "Essay", label: "Jawaban Teks / Esai" },
  { value: "Options", label: "Pilihan Ganda" },
] as const;
