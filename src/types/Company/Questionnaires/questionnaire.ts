export type QuestionnaireQuestionType = 'Essay' | 'Options' | 'Scale';

export const QUESTIONNAIRE_QUESTION_TYPE_OPTIONS: QuestionnaireQuestionType[] = ['Essay', 'Options', 'Scale'];

export const QUESTIONNAIRE_QUESTION_TYPE_LABELS: Record<QuestionnaireQuestionType, string> = {
  Essay: 'Esai',
  Options: 'Pilihan',
  Scale: 'Skala 1-5',
};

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
  created_at: string | null;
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
