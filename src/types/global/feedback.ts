export interface FeedbackQuestion {
  id: number;
  question: string;
  question_type: "Options" | "Essay" | "Scale";
  options: string[] | null;
  is_required: boolean;
  display_order?: number;
}

export interface Feedback {
  id: number;
  title: string;
  target_role: string;
  is_active: boolean;
  is_submitted?: boolean;
  submitted_response?: {
    id: number;
    internship_placement_id: number;
    answers: { question_id: number; answer_text: string }[];
  } | null;
  questions: FeedbackQuestion[];
  questions_count?: number;
  created_at: string;
}

interface FeedbackAnswer {
  question_id: number;
  answer_text: string;
}

export interface FeedbackResponse {
  id: number;
  school_feedback_id: number;
  school_feedback?: {
    id: number;
    title: string;
    target_role: string;
  } | null;
  internship_placement_id: number;
  responder_user_id: number;
  responder?: {
    id: number;
    full_name: string;
  } | null;
  placement?: {
    id: number;
    student?: {
      id: number;
      full_name: string;
      class?: {
        id: number;
        name: string;
        major?: {
          id: number;
          code: string;
        } | null;
      } | null;
    } | null;
  } | null;
  submitted_at?: string;
  answers?: {
    id: number;
    response_id: number;
    question_id: number;
    question_text?: string;
    answer_text: string;
    created_at?: string;
  }[];
}

export interface FeedbackReport {
  id: number;
  title: string;
  target_role: string;
  total_responses: number;
  report: {
    question_id: number;
    question_text: string;
    type: "Options" | "Essay" | "Scale";
    total_responses: number;
    summary: {
      average?: number;
      distribution?: Record<string, number>;
      answers?: string[];
    };
  }[];
}

export interface FeedbackPayload {
  title?: string;
  target_role?: string;
  is_active?: boolean;
  questions?: {
    question_text: string;
    type: "Options" | "Essay" | "Scale";
    options: string[] | null;
    is_required: boolean;
    display_order?: number;
  }[];
  school_feedback_id?: number | string;
  internship_placement_id?: number | string;
  answers?: FeedbackAnswer[];
}
export type FeedbackResponsePayload = FeedbackPayload;
