import { z } from "zod";

// ---------------------------------------------------------------------------
// Placement Schema (Penempatan Siswa PKL)
// ---------------------------------------------------------------------------
export const placementSchema = z.object({
  student_id: z.coerce.number().min(1, "Siswa PKL wajib dipilih"),
  internship_period_id: z.coerce.number().min(1, "Periode PKL wajib dipilih"),
  placement_type: z.enum(["Industry", "Entrepreneurship"], {
    required_error: "Tipe penempatan wajib dipilih",
  }),
  company_id: z.coerce.number().optional().nullable(),
  school_supervisor_id: z.coerce.number().min(1, "Guru Pembimbing Sekolah wajib dipilih"),
  school_assessment_template_id: z.coerce.number().min(1, "Template Penilaian Sekolah wajib dipilih"),
  start_date: z.string().min(1, "Tanggal Mulai PKL wajib diisi"),
  end_date: z.string().min(1, "Tanggal Selesai PKL wajib diisi"),
  status: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export type PlacementInput = z.infer<typeof placementSchema>;
