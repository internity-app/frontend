import { z } from "zod";

export const defenseAssessmentSchema = z.object({
  internship_placement_id: z.number({ required_error: "Silakan pilih siswa yang akan dinilai" }).min(1, "Silakan pilih siswa yang akan dinilai"),
  scores: z.array(
    z.object({
      template_item_id: z.number(),
      score: z.number({ invalid_type_error: "Nilai harus berupa angka" }).min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
    })
  ).min(1, "Skor kriteria aspek wajib diisi"),
  notes: z.string().nullable().optional(),
});

export type DefenseAssessmentInput = z.infer<typeof defenseAssessmentSchema>;

export const companyAssessmentSchema = z.object({
  internship_placement_id: z.number().min(1, "Penempatan siswa wajib ada"),
  company_assessment_template_id: z.coerce.number().min(1, "Pilih template penilaian industri"),
  scores: z.array(
    z.object({
      template_item_id: z.number(),
      score: z.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
    })
  ),
  notes: z.string().nullable().optional(),
});

export type CompanyAssessmentInput = z.infer<typeof companyAssessmentSchema>;


