import { z } from "zod";

export const academicYearSchema = z.object({
  name: z.string().min(1, "Nama tahun ajaran wajib diisi"),
  is_active: z.boolean(),
});

export const periodFormSchema = z
  .object({
    academic_year_id: z.coerce.number().min(1, "Silakan pilih tahun ajaran"),
    name: z.string().min(1, "Nama periode PKL wajib diisi"),
    start_date: z.string().min(1, "Tanggal mulai wajib diisi"),
    end_date: z.string().min(1, "Tanggal selesai wajib diisi"),
    is_active: z.boolean(),
  })
  .refine((data) => !data.start_date || !data.end_date || new Date(data.start_date) < new Date(data.end_date), {
    message: "Tanggal mulai harus sebelum tanggal selesai",
    path: ["end_date"],
  });

export type AcademicYearInput = z.infer<typeof academicYearSchema>;
export type PeriodFormInput = z.infer<typeof periodFormSchema>;
