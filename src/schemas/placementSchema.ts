import { z } from "zod";

// ---------------------------------------------------------------------------
// Placement Schema (Penempatan Siswa PKL)
// ---------------------------------------------------------------------------
export const placementSchema = z.object({
  student_id: z.string().min(1, "Siswa PKL wajib dipilih"),
  internship_period_id: z.string().min(1, "Periode PKL wajib dipilih"),
  placement_type: z.enum(["Industry", "Entrepreneurship"], {
    required_error: "Tipe penempatan wajib dipilih",
  }),
  company_id: z.string().optional(),
  school_supervisor_id: z.string().min(1, "Guru Pembimbing Sekolah wajib dipilih"),
  school_assessment_template_id: z.string().min(1, "Template Penilaian Sidang wajib dipilih"),
  start_date: z.string().min(1, "Tanggal Mulai PKL wajib diisi"),
  end_date: z.string().min(1, "Tanggal Selesai PKL wajib diisi"),
  status: z.string().min(1, "Status penempatan wajib dipilih"),
  notes: z.string().optional(),
});

export type PlacementInput = z.infer<typeof placementSchema>;
