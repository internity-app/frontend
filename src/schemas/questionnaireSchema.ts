import { z } from "zod";

export const questionnaireQuestionSchema = z.object({
  question_text: z.string().min(1, "Teks pertanyaan wajib diisi"),
  type: z.enum(["Options", "Essay", "Scale"]),
  options: z.array(z.string()).optional(),
  is_required: z.boolean(),
});

export const questionnaireFormSchema = z.object({
  company_id: z.string().min(1, "Silakan pilih perusahaan mitra target"),
  title: z.string().min(1, "Judul kuesioner wajib diisi"),
  is_active: z.boolean(),
  questions: z.array(questionnaireQuestionSchema).min(1, "Minimal harus ada 1 butir soal pertanyaan"),
});

export type QuestionnaireFormInput = z.infer<typeof questionnaireFormSchema>;
