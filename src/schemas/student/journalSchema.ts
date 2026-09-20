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

export const dailyReportSchema = z.object({
  internship_placement_id: z.number().optional(),
  report_date: z.string().min(1, 'Tanggal jurnal wajib diisi'),
  start_time: z.string().min(1, 'Jam masuk wajib diisi'),
  end_time: z.string().min(1, 'Jam keluar wajib diisi'),
  work_description: z.string().min(10, 'Deskripsi kegiatan minimal 10 karakter'),
  tools: z.string().optional(),
  skills: z.string().optional(),
  obstacles: z.string().optional(),
  solutions: z.string().optional(),
  file_ids: z.array(z.number()).optional(),
  attachments: z.any().optional(),
  report_status: z.enum(["Draft", "Submitted", "Pending", "Approved", "Revision", "Rejected"]).optional(),
});

export type DailyReportFormData = z.infer<typeof dailyReportSchema>;
