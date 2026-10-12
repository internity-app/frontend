export type {
  Questionnaire,
  QuestionnaireQuestion,
} from '@/types/Company/Questionnaires/questionnaire';

export interface SubmitQuestionnaireResponsePayload {
  company_questionnaire_id: number;
  /**
   * Dibutuhkan service meski rule request menandainya nullable.
   */
  internship_placement_id: number;
  answers: Array<{ question_id: number; answer_text: string }>;
}

export interface QuestionnaireResponseResult {
  id: number;
}

export interface StudentQuestionnaireParams {
  internship_placement_id?: number;
}
