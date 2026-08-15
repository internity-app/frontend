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
  questions: FeedbackQuestion[];
  questions_count?: number;
  created_at: string;
}

export interface FeedbackAnswer {
  question_id: number;
  answer_text: string;
}

export interface FeedbackPayload {
  title: string;
  target_role: string;
  is_active: boolean;
  questions: {
    question: string;
    question_type: "Options" | "Essay" | "Scale";
    options: string[] | null;
    is_required: boolean;
    display_order?: number;
  }[];
}

export interface FeedbackResponsePayload {
  school_feedback_id?: number | string;
  internship_placement_id: number | string;
  answers: { question_id: number; answer_text: string }[];
}
