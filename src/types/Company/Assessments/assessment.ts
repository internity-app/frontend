// Mengikuti SubmitCompanyAssessmentRequest
export interface CompanyAssessmentScorePayload {
  template_item_id: number;
  score: number;
  notes?: string | null;
}

export interface CompanyAssessmentPayload {
  internship_placement_id: number;
  company_assessment_template_id: number;
  notes?: string | null;
  scores: CompanyAssessmentScorePayload[];
}

// Mengikuti CompanyAssessmentScoreResource
export interface CompanyAssessmentScore {
  id: number;
  company_assessment_id: number;
  company_assessment_template_item_id: number;
  component_name: string | null;
  weight: number | null;
  maximum_score: number | null;
  score: number;
  notes: string | null;
  created_at: string | null;
}

// Mengikuti CompanyAssessmentResource
export interface CompanyAssessment {
  id: number;
  internship_placement_id: number;
  internship_placement?: {
    id: number;
    student: {
      id: number;
      full_name: string | null;
      student_number: string | null;
    } | null;
  };
  company_assessment_template_id: number | null;
  company_assessment_template?: { id: number; name: string };
  total_score: number | null;
  notes: string | null;
  scores?: CompanyAssessmentScore[];
  created_at: string | null;
  updated_at: string | null;
}

// Backend hanya menerapkan internship_placement_id, internship_period_id, dan search
export interface CompanyAssessmentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  internship_period_id?: number;
  internship_placement_id?: number;
}

// Mengikuti AssessmentService::getCompanyAssessmentFilterOptions
export interface CompanyAssessmentFilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{
    id: number;
    academic_year_id: number;
    name: string;
    start_date: string;
    end_date: string;
    is_active: boolean;
  }>;
  assessment_templates: Array<{ id: number; company_id: number; name: string }>;
}

// Mengikuti AssessmentTemplateResource (company-assessment-templates)
export interface CompanyAssessmentTemplateItem {
  id: number;
  component_name: string;
  weight: number;
  maximum_score: number | null;
  display_order: number | null;
}

export interface CompanyAssessmentTemplateDetail {
  id: number;
  name: string;
  company: { id: number; name: string } | null;
  items: CompanyAssessmentTemplateItem[];
}
