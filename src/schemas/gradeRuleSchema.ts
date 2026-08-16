import { z } from "zod";

export const gradeRuleSchema = z.object({
  min_score: z.number().min(0, "Nilai minimal adalah 0").max(100, "Nilai maksimal adalah 100"),
  max_score: z.number().min(0, "Nilai minimal adalah 0").max(100, "Nilai maksimal adalah 100"),
  predicate: z.string().min(1, "Predikat wajib diisi").max(50, "Maksimal 50 karakter"),
  description: z.string().max(255, "Maksimal 255 karakter").nullable().optional(),
}).refine(data => data.max_score >= data.min_score, {
  message: "Nilai maksimal harus lebih besar atau sama dengan nilai minimal",
  path: ["max_score"]
});

export type GradeRuleInput = z.infer<typeof gradeRuleSchema>;
