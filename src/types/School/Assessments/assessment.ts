import type { AssessmentComponent, AssessorMode } from '@/types/School/AssessmentTemplates/assessmentTemplate';

export interface AssessmentScore {
  id: number;
  component_id: number;
  score: number;
  original_score?: number;
  adjusted_score?: number | null;
  is_adjusted?: boolean;
}

export interface PlacementAssessment {
  id: number;
  internship_placement_id: number;
  internship_placement?: {
    id: number;
    placement_type: 'Industry' | 'School';
    student: { id: number; full_name: string | null; student_number: string | null } | null;
    company: { id: number; name: string } | null;
  };
  assessment_template_id: number;
  assessment_template: {
    id: number;
    name: string;
    assessor_mode: AssessorMode;
    components: AssessmentComponent[];
  } | null;
  school_notes: string | null;
  company_notes: string | null;
  scores: AssessmentScore[];
  school_score: number | null;
  company_score: number | null;
  total_score: number | null;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
}

export interface AssessmentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  internship_period_id?: number;
  assessment_template_id?: number;
}

export interface AssessmentFormTemplate {
  id: number;
  name: string;
  assessor_mode: AssessorMode;
  assessment_id: number | null;
  can_submit: boolean;
  components: AssessmentComponent[];
  scores: Array<{ component_id: number; score: number }>;
}

export interface AssessmentFormOptions {
  placement: {
    id: number;
    placement_type: 'Industry' | 'School';
    period_ended: boolean;
    is_locked: boolean;
  };
  templates: AssessmentFormTemplate[];
}

export interface AssessmentScoreInput {
  component_id: number;
  score: number;
}

export interface SubmitAssessmentPayload {
  internship_placement_id: number;
  assessment_template_id: number;
  scores: AssessmentScoreInput[];
  school_notes?: string | null;
}

export interface CorrectAssessmentPayload {
  scores: AssessmentScoreInput[];
  school_notes?: string | null;
}
