import { InternshipPlacement } from "@/types/school/placement";
import { SchoolAssessmentTemplate } from "@/types/school/schoolAssessmentTemplate";

interface SchoolAssessmentScore {
  id: number;
  school_assessment_id: number;
  school_assessment_template_item_id: number;
  score: number;
  component_name?: string;
  weight?: number;
  notes?: string;
  template_item?: { id?: number; component_name?: string; weight?: number };
}

export interface SchoolAssessment {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  school_assessment_template_id: number;
  school_assessment_template?: SchoolAssessmentTemplate;
  total_score: number | null;
  final_score?: number;
  notes?: string;
  scores?: SchoolAssessmentScore[];
  created_at?: string;
  updated_at?: string | null;
}

export interface SchoolAssessmentPayload {
  internship_placement_id: number;
  scores: { template_item_id: number; score: number }[];
  notes?: string;
}
