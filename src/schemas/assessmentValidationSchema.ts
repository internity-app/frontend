import { z } from "zod";

// ---------------------------------------------------------------------------
// 1. Defense Assessment Schema (Penilaian Sekolah PKL Sekolah)
// ---------------------------------------------------------------------------
export const defenseAssessmentSchema = z.object({
  internship_placement_id: z.number().min(1, "Penempatan siswa wajib ada"),
  school_assessment_template_id: z.number().min(1, "Template penilaian wajib dipilih"),
  scores: z.array(
    z.object({
      template_item_id: z.number(),
      score: z.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
    })
  ).min(1, "Skor kriteria aspek wajib diisi"),
  notes: z.string().nullable().optional(),
});

export type DefenseAssessmentInput = z.infer<typeof defenseAssessmentSchema>;

// ---------------------------------------------------------------------------
// 2. Company Assessment Schema (Penilaian Evaluasi Industri/DUDI)
// ---------------------------------------------------------------------------
export const companyAssessmentSchema = z.object({
  internship_placement_id: z.number().min(1, "Penempatan siswa wajib ada"),
  company_assessment_template_id: z.string().min(1, "Pilih template penilaian industri"),
  scores: z.array(
    z.object({
      template_item_id: z.number(),
      score: z.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
    })
  ),
  notes: z.string().nullable().optional(),
});

export type CompanyAssessmentInput = z.infer<typeof companyAssessmentSchema>;


