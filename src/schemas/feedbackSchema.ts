import { z } from "zod";

export const feedbackQuestionSchema = z.object({
  id: z.number().optional(),
  question: z.string().min(1, "Teks pertanyaan wajib diisi"),
  question_type: z.enum(["Options", "Essay", "Scale"]),
  options: z.array(z.string()).nullable(),
  is_required: z.boolean(),
});

export const feedbackFormSchema = z.object({
  title: z.string().min(1, "Judul formulir feedback wajib diisi"),
  target_role: z.string().min(1, "Target responden wajib dipilih"),
  is_active: z.boolean(),
  questions: z.array(feedbackQuestionSchema).min(1, "Minimal harus ada 1 butir pertanyaan"),
});

export const fillFeedbackFormSchema = z.object({
  internship_placement_id: z.string().min(1, "Silakan pilih penempatan siswa terlebih dahulu"),
  answers: z.record(z.string(), z.string()),
});

export type FeedbackFormInput = z.infer<typeof feedbackFormSchema>;
export type FillFeedbackFormInput = z.infer<typeof fillFeedbackFormSchema>;
