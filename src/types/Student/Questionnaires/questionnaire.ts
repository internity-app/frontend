export type {
  Questionnaire,
  QuestionnaireQuestion,
} from '@/types/Company/Questionnaires/questionnaire';

// SubmitCompanyQuestionnaireResponseRequest. `internship_placement_id` dibutuhkan service meski rule request menandainya nullable.
export interface SubmitQuestionnaireResponsePayload {
  company_questionnaire_id: number;
  internship_placement_id: number;
  answers: Array<{ question_id: number; answer_text: string }>;
}

// QuestionnaireResponseResource (hanya id yang dipakai setelah pengiriman)
export interface QuestionnaireResponseResult {
  id: number;
}

// Hanya `internship_placement_id` yang diteruskan ke tampilan; backend menentukan perusahaan dari penempatan aktif siswa
export interface StudentQuestionnaireParams {
  internship_placement_id?: number;
}
