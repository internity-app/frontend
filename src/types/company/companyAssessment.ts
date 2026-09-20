import { InternshipPlacement } from "@/types/school/placement";
import { CompanyAssessmentTemplate } from "@/types/company/companyAssessmentTemplate";

interface CompanyAssessmentScore {
  id: number;
  company_assessment_id: number;
  company_assessment_template_item_id: number;
  score: number;
  component_name?: string;
  weight?: number;
  template_item?: { component_name?: string; weight?: number };
  company_assessment_template_item?: { component_name?: string; weight?: number };
}

export interface CompanyAssessment {
  id: number;
  internship_placement_id: number;
  company_assessment_template_id: number;
  total_score: number;
  notes?: string;
  internship_placement?: InternshipPlacement;
  company_assessment_template?: CompanyAssessmentTemplate;
  scores?: CompanyAssessmentScore[];
  created_at?: string;
  updated_at?: string;
}

export interface CompanyAssessmentPayload {
  internship_placement_id: number;
  company_assessment_template_id: number;
  scores: { template_item_id: number; score: number }[];
  notes?: string;
}