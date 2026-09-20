import { z } from "zod";

export const feedbackQuestionSchema = z.object({
  id: z.number().optional(),
  question_text: z.string().min(1, "Teks pertanyaan wajib diisi"),
  type: z.enum(["Options", "Essay", "Scale"]),
  options: z.array(z.string()).nullable(),
  is_required: z.boolean(),
  display_order: z.number().optional(),
});

export const feedbackFormSchema = z.object({
  title: z.string().min(1, "Judul formulir feedback wajib diisi"),
  target_role: z.string().min(1, "Target responden wajib dipilih"),
  is_active: z.boolean(),
  questions: z.array(feedbackQuestionSchema).min(1, "Minimal harus ada 1 butir pertanyaan"),
});

export const fillFeedbackFormSchema = z.object({
  school_feedback_id: z.coerce.number().optional(),
  company_feedback_id: z.coerce.number().optional(),
  internship_placement_id: z.coerce.number().min(1, "Silakan pilih penempatan siswa terlebih dahulu"),
  answers: z.record(z.string(), z.string()),
});

export const fillFeedbackPayloadSchema = z.object({
  school_feedback_id: z.coerce.number().optional(),
  company_feedback_id: z.coerce.number().optional(),
  internship_placement_id: z.coerce.number().min(1, "Silakan pilih penempatan siswa terlebih dahulu"),
  answers: z.array(z.object({ question_id: z.number(), answer_text: z.string() })),
});

export type FeedbackFormInput = z.infer<typeof feedbackFormSchema>;
export type FillFeedbackFormInput = z.infer<typeof fillFeedbackFormSchema>;
export type FeedbackResponsePayload = z.infer<typeof fillFeedbackPayloadSchema>;
