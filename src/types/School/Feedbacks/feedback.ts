// Sumber: backend App\Enums\TargetRole & App\Enums\QuestionType
export type FeedbackTargetRole = 'Student' | 'Parent' | 'SchoolSupervisor' | 'CompanySupervisor';
export type FeedbackQuestionType = 'Options' | 'Essay' | 'Scale';

export const FEEDBACK_TARGET_ROLE_OPTIONS: FeedbackTargetRole[] = ['Student', 'Parent', 'SchoolSupervisor', 'CompanySupervisor'];
export const FEEDBACK_QUESTION_TYPE_OPTIONS: FeedbackQuestionType[] = ['Essay', 'Options', 'Scale'];

export const FEEDBACK_TARGET_ROLE_LABELS: Record<FeedbackTargetRole, string> = {
  Student: 'Siswa',
  Parent: 'Orang Tua / Wali',
  SchoolSupervisor: 'Guru Pembimbing',
  CompanySupervisor: 'Pembimbing Industri',
};

export const FEEDBACK_QUESTION_TYPE_LABELS: Record<FeedbackQuestionType, string> = {
  Essay: 'Esai',
  Options: 'Pilihan',
  Scale: 'Skala 1-5',
};

export const FEEDBACK_SCALE_LABELS: Record<string, string> = {
  '1': '1 - Sangat Kurang',
  '2': '2 - Kurang',
  '3': '3 - Cukup',
  '4': '4 - Baik',
  '5': '5 - Sangat Baik',
};

// FeedbackResource::questions (bentuk BACA; berbeda dari bentuk tulis question_text/type)
export interface FeedbackQuestion {
  id: number;
  question: string;
  question_type: FeedbackQuestionType;
  options: string[] | null;
  is_required: boolean;
  display_order: number;
}

export interface FeedbackSubmittedAnswer {
  question_id: number;
  answer_text: string;
}

export interface FeedbackSubmittedResponse {
  id: number;
  internship_placement_id: number | null;
  answers: FeedbackSubmittedAnswer[];
}

// FeedbackResource
export interface Feedback {
  id: number;
  title: string;
  target_role: FeedbackTargetRole;
  is_active: boolean;
  is_submitted: boolean;
  submitted_response: FeedbackSubmittedResponse | null;
  questions: FeedbackQuestion[];
  created_at: string | null;
}

export interface FeedbackFilters {
  page?: number;
  per_page?: number;
  search?: string;
  target_role?: FeedbackTargetRole;
  // Backend: where('is_active', value) -> kirim 1 / 0
  is_active?: 0 | 1;
}

// Payload tulis (StoreFeedbackRequest / UpdateFeedbackRequest)
export interface FeedbackQuestionPayload {
  question_text: string;
  type: FeedbackQuestionType;
  options: string[] | null;
  is_required: boolean;
}

export interface FeedbackPayload {
  title: string;
  target_role: FeedbackTargetRole;
  is_active: boolean;
  questions?: FeedbackQuestionPayload[];
}

// FeedbackReportController::report
export interface FeedbackReportQuestion {
  question_id: number;
  question_text: string;
  type: FeedbackQuestionType;
  total_responses: number;
  summary: {
    average?: number;
    distribution?: Record<string, number>;
    answers?: string[];
  };
}

export interface FeedbackReport {
  id: number;
  title: string;
  target_role: FeedbackTargetRole;
  total_responses: number;
  report: FeedbackReportQuestion[];
}

// FeedbackAnswerResource
export interface FeedbackResponseAnswer {
  id: number;
  response_id: number;
  question_id: number;
  question_text: string | null;
  answer_text: string;
  created_at: string | null;
}

// FeedbackResponseResource
export interface FeedbackResponse {
  id: number;
  school_feedback_id: number;
  school_feedback: { id: number; title: string; target_role: FeedbackTargetRole } | null;
  internship_placement_id: number | null;
  responder_user_id: number | null;
  responder: { id: number; full_name: string | null } | null;
  placement: {
    id: number;
    student: {
      id: number;
      full_name: string | null;
      class: { id: number; name: string; major: { id: number; code: string } | null } | null;
    } | null;
  } | null;
  submitted_at: string | null;
  answers?: FeedbackResponseAnswer[];
}

// Filter yang diterima FeedbackReportRequest (school/reports/feedbacks/responses)
export interface FeedbackResponseFilters {
  page?: number;
  per_page?: number;
  school_feedback_id?: number;
  internship_placement_id?: number;
  responder_user_id?: number;
  class_id?: number;
  major_id?: number;
  internship_period_id?: number;
  search?: string;
  target_role?: FeedbackTargetRole;
}

export type FeedbackExportFormat = 'excel' | 'pdf';

export interface FeedbackExportParams extends Omit<FeedbackResponseFilters, 'page' | 'per_page'> {
  format?: FeedbackExportFormat;
}

// SubmitSchoolFeedbackResponseRequest
export interface SubmitFeedbackResponsePayload {
  school_feedback_id: number;
  internship_placement_id: number;
  answers: Array<{ question_id: number; answer_text: string }>;
}
