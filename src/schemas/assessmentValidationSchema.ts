import { z } from "zod";

// ---------------------------------------------------------------------------
// 1. Defense Assessment Schema (Penilaian Sidang PKL Sekolah)
// ---------------------------------------------------------------------------
export const defenseAssessmentSchema = z.object({
  internship_placement_id: z.number().min(1, "Penempatan siswa wajib ada"),
  school_assessment_template_id: z.number().min(1, "Template penilaian wajib dipilih"),
  scores: z.array(
    z.object({
      template_item_id: z.number(),
      score: z.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
      notes: z.string().nullable().optional(),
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
});

export type CompanyAssessmentInput = z.infer<typeof companyAssessmentSchema>;

// ---------------------------------------------------------------------------
// 3. Attendance Validation Schema
// ---------------------------------------------------------------------------
export const attendanceValidationSchema = z.object({
  verification_status: z.enum(["Approved", "Rejected"], {
    required_error: "Pilih status absensi",
  }),
  is_overtime: z.boolean().optional(),
  notes: z.string().optional(),
});

export type AttendanceValidationInput = z.infer<typeof attendanceValidationSchema>;

// ---------------------------------------------------------------------------
// 4. Force Checkout Schema
// ---------------------------------------------------------------------------
export const forceCheckoutSchema = z.object({
  force_checkout_time: z.string().min(1, "Jam pulang wajib diisi"),
  notes: z.string().min(1, "Alasan pengisian paksa wajib diisi"),
});

export type ForceCheckoutInput = z.infer<typeof forceCheckoutSchema>;

// ---------------------------------------------------------------------------
// 5. Manual Attendance Schema
// ---------------------------------------------------------------------------
export const manualAttendanceSchema = z.object({
  notes: z.string().optional(),
});

export type ManualAttendanceInput = z.infer<typeof manualAttendanceSchema>;

// ---------------------------------------------------------------------------
// 6. Daily Journal Validation Schema
// ---------------------------------------------------------------------------
export const journalValidationSchema = z.object({
  report_status: z.enum(["Approved", "Revision", "Rejected"], {
    required_error: "Pilih status jurnal",
  }),
  feedback: z.string().optional(),
});

export type JournalValidationInput = z.infer<typeof journalValidationSchema>;

// ---------------------------------------------------------------------------
// 7. Weekly Approval Validation Schema
// ---------------------------------------------------------------------------
export const weeklyValidationSchema = z.object({
  status: z.enum(["Approved", "Rejected"], {
    required_error: "Pilih status persetujuan",
  }),
  notes: z.string().optional(),
});

export type WeeklyValidationInput = z.infer<typeof weeklyValidationSchema>;
