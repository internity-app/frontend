import type { AssessmentScoreInput } from '@/types/School/Assessments/assessment';

export interface CompanyAssessmentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  internship_period_id?: number;
  assessment_template_id?: number;
}

export interface CompanyAssessmentPayload {
  internship_placement_id: number;
  assessment_template_id: number;
  scores: AssessmentScoreInput[];
  company_notes?: string | null;
}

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
  assessment_templates: Array<{ id: number; school_id: number; internship_period_id: number; name: string }>;
}
