export type QuestionnaireQuestionType = 'Essay' | 'Options' | 'Scale';

export const QUESTIONNAIRE_QUESTION_TYPE_OPTIONS = ['Essay', 'Options', 'Scale'] as const;

/**
 * Bentuk baca; bentuk tulis memakai question_text/type.
 */
export interface QuestionnaireQuestion {
  id: number;
  question: string;
  question_type: QuestionnaireQuestionType;
  options: string[] | null;
  is_required: boolean;
  display_order: number;
}

export interface QuestionnaireSubmittedResponse {
  id: number;
  internship_placement_id: number | null;
  answers: Array<{ question_id: number; answer_text: string }>;
}

export interface Questionnaire {
  id: number;
  company_id: number;
  company: { id: number; name: string } | null;
  title: string;
  is_active: boolean;
  is_submitted: boolean;
  submitted_response?: QuestionnaireSubmittedResponse | null;
  questions: QuestionnaireQuestion[];
  responses_count?: number;
  eligible_count?: number;
  created_at: string | null;
}

export type QuestionnaireRespondentStatus = 'answered' | 'unanswered';

export interface QuestionnaireRespondentStudent {
  id: number | null;
  name: string | null;
  student_number: string | null;
  class_name: string | null;
}

export interface QuestionnaireRespondent {
  internship_placement_id: number;
  student: QuestionnaireRespondentStudent;
  status: QuestionnaireRespondentStatus;
  response_id: number | null;
  submitted_at: string | null;
}

export interface QuestionnaireRespondentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: QuestionnaireRespondentStatus;
}

export interface QuestionnaireResponseDetail {
  id: number;
  company_questionnaire_id: number;
  internship_placement_id: number;
  student: QuestionnaireRespondentStudent;
  submitted_at: string | null;
  answers: Array<{ id: number; question_id: number; question_text: string | null; answer_text: string }>;
}

export interface QuestionnaireReportQuestion {
  question_id: number;
  question_text: string;
  type: QuestionnaireQuestionType;
  total_responses: number;
  summary: {
    average?: number;
    distribution?: Record<string, number>;
  };
}

export interface QuestionnaireReport {
  id: number;
  title: string;
  total_responses: number;
  report: QuestionnaireReportQuestion[];
}

export interface QuestionnaireQuestionPayload {
  question_text: string;
  type: QuestionnaireQuestionType;
  options: string[] | null;
  is_required: boolean;
}

export interface QuestionnairePayload {
  company_id?: number;
  title: string;
  is_active: boolean;
  questions?: QuestionnaireQuestionPayload[];
}

export interface QuestionnaireFilters {
  page?: number;
  per_page?: number;
  search?: string;
  is_active?: 0 | 1;
  company_id?: number;
}
