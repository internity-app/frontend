// Backend tidak menyimpan catatan per komponen (tabel t_school_assessment_scores tanpa kolom notes)
export interface AssessmentScore {
  template_item_id: number;
  score: number;
}

export interface AssessmentPayload {
  internship_placement_id: number;
  notes?: string | null;
  scores: AssessmentScore[];
}

// Mirrors backend SchoolAssessmentScoreResource
export interface AssessmentItem {
  id: number;
  school_assessment_id: number;
  school_assessment_template_item_id: number;
  component_name: string | null;
  weight: number | null;
  maximum_score: number | null;
  score: number;
  notes: string | null;
  created_at: string | null;
}

// Mirrors backend SchoolAssessmentResource
export interface Assessment {
  id: number;
  internship_placement_id: number;
  school_assessment_template_id: number | null;
  school_assessment_template?: { id: number; name: string };
  total_score: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  scores?: AssessmentItem[];
  internship_placement?: {
    id: number;
    student: {
      id: number;
      full_name: string | null;
      student_number: string | null;
    } | null;
  };
}

export interface AssessmentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  internship_period_id?: number;
}
