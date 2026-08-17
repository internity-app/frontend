import { z } from "zod";

// ---------------------------------------------------------------------------
// Announcement Schema (Informasi & Lowongan PKL)
// ---------------------------------------------------------------------------
export const announcementSchema = z.object({
  title: z.string().min(1, "Judul pengumuman wajib diisi"),
  type: z.enum(["announcement", "vacancy"], {
    required_error: "Tipe informasi wajib dipilih",
  }),
  target_type: z.enum(["all_school", "specific_majors"], {
    required_error: "Target sasaran penerima wajib dipilih",
  }),
  content: z.string().min(1, "Isi pengumuman wajib diisi"),
  published_at: z.string().optional(),
  expires_at: z.string().nullable().optional(),
});

export type AnnouncementInput = z.infer<typeof announcementSchema>;
