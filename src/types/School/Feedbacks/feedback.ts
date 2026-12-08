import type { ReportExportFormat } from '@/types/api';

export type FeedbackTargetRole = 'Student' | 'Parent' | 'SchoolSupervisor' | 'CompanySupervisor';
export type FeedbackQuestionType = 'Options' | 'Essay' | 'Scale';

export const FEEDBACK_TARGET_ROLE_OPTIONS: FeedbackTargetRole[] = ['Student', 'Parent', 'SchoolSupervisor', 'CompanySupervisor'];
export const FEEDBACK_QUESTION_TYPE_OPTIONS = ['Essay', 'Options', 'Scale'] as const;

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
  submitted_at?: string | null;
  can_edit?: boolean;
  answers: FeedbackSubmittedAnswer[];
}

export interface Feedback {
  id: number;
  internship_period_id: number;
  internship_period: { id: number; name: string } | null;
  title: string;
  target_role: FeedbackTargetRole;
  is_active: boolean;
  responses_count?: number;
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
  is_active?: 0 | 1;
  internship_period_id?: number;
}

export interface FeedbackQuestionPayload {
  question_text: string;
  type: FeedbackQuestionType;
  options: string[] | null;
  is_required: boolean;
}

export interface FeedbackPayload {
  internship_period_id: number;
  title: string;
  target_role: FeedbackTargetRole;
  is_active: boolean;
  questions?: FeedbackQuestionPayload[];
}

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

export interface FeedbackResponseAnswer {
  id: number;
  response_id: number;
  question_id: number;
  question_text: string | null;
  answer_text: string;
  created_at: string | null;
}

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

export interface FeedbackExportParams extends Omit<FeedbackResponseFilters, 'page' | 'per_page'> {
  format?: ReportExportFormat;
}

export interface SubmitFeedbackResponsePayload {
  school_feedback_id: number;
  internship_placement_id: number;
  answers: Array<{ question_id: number; answer_text: string }>;
}
