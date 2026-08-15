import { z } from "zod";

export const journalValidationSchema = z.object({
  report_status: z.enum(["Approved", "Revision", "Rejected"], {
    required_error: "Status validasi jurnal wajib dipilih.",
  }),
  feedback: z.string().optional(),
});

export type JournalValidationFormData = z.infer<typeof journalValidationSchema>;

export const weeklyValidationSchema = z.object({
  status: z.enum(["Approved", "Rejected"], {
    required_error: "Pilih status persetujuan",
  }),
  notes: z.string().optional(),
});

export type WeeklyValidationFormData = z.infer<typeof weeklyValidationSchema>;
