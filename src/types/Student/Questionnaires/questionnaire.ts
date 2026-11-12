export type {
  Questionnaire,
  QuestionnaireQuestion,
} from '@/types/Company/Questionnaires/questionnaire';

export interface StudentQuestionnaireParams {
  internship_placement_id?: number;
}

export interface SubmitQuestionnaireResponsePayload {
  company_questionnaire_id: number;
  internship_placement_id: number;
  answers: Array<{ question_id: number; answer_text: string }>;
}

export interface QuestionnaireResponseResult {
  id: number;
}

