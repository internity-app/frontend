import { z } from "zod";

// ---------------------------------------------------------------------------
// Follow-Up Schema (Catatan Pembinaan Siswa)
// ---------------------------------------------------------------------------
export const followUpSchema = z.object({
  internship_placement_id: z.string().min(1, "Siswa PKL / Penempatan wajib dipilih"),
  category: z.enum(["Recommendation", "Coaching", "Note", "Evaluation"], {
    required_error: "Kategori pembinaan wajib dipilih",
  }),
  content: z.string().min(1, "Isi catatan pembinaan wajib diisi"),
  status: z.enum(["Pending", "Completed"], {
    required_error: "Status wajib dipilih",
  }),
});

export type FollowUpInput = z.infer<typeof followUpSchema>;
