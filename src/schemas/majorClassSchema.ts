import { z } from "zod";

export const majorFormSchema = z.object({
  code: z.string().min(1, "Kode jurusan wajib diisi"),
  name: z.string().min(1, "Nama jurusan wajib diisi"),
  description: z.string().optional().nullable(),
  head_of_major_id: z.string().optional().nullable(),
});

export const classFormSchema = z.object({
  level: z.string().min(1, "Silakan pilih tingkat kelas"),
  name: z.string().min(1, "Nama kelompok kelas wajib diisi"),
  major_id: z.string().min(1, "Silakan pilih jurusan penampung"),
  homeroom_teacher_id: z.string().optional().nullable(),
});

export type MajorFormInput = z.infer<typeof majorFormSchema>;
export type ClassFormInput = z.infer<typeof classFormSchema>;