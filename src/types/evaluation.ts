import { Company } from "./company";
import { Student } from "./student";
import { InternshipPlacement } from "./placement";
import { User } from "./auth";

export interface QuestionnaireQuestion {
  id: number;
  question_text: string;
  question_type: string;
  options?: string[];
  is_required?: boolean;
}

export interface Questionnaire {
  id: number;
  title: string;
  description?: string | null;
  company_id?: number | null;
  company?: Company | null;
  questions?: QuestionnaireQuestion[];
  is_active?: boolean;
  created_at?: string;
}

export interface CompanyQuestionnaireQuestion {
  id?: number;
  question_text: string;
  question?: string;
  type: "Options" | "Essay" | "Scale";
  question_type?: "Options" | "Essay" | "Scale";
  options?: string[];
  is_required?: boolean;
  display_order?: number;
}

export interface CompanyQuestionnaire {
  id: number;
  company_id: number;
  company?: Company;
  title: string;
  is_active: boolean;
  questions?: CompanyQuestionnaireQuestion[];
  created_at?: string;
}

export interface CompanyQuestionnaireAnswer {
  id: number;
  response_id: number;
  question_id: number;
  question_text?: string;
  answer_text: string;
  created_at?: string;
}

export interface CompanyQuestionnaireResponse {
  id: number;
  company_questionnaire_id: number;
  internship_placement_id: number;
  student_id: number;
  student?: Student;
  submitted_at?: string;
  answers?: CompanyQuestionnaireAnswer[];
}

export interface FeedbackQuestion {
  id: number;
  question: string;
  question_text?: string;
  type?: "Options" | "Essay" | "Scale";
  question_type?: "Options" | "Essay" | "Scale";
  options: string[];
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

export type FollowUpCategory = "Recommendation" | "Coaching" | "Note" | "Evaluation";
export type FollowUpStatusType = "Completed" | "Pending";

export interface FollowUp {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  student_name?: string;
  student?: { full_name?: string; student_number?: string };
  supervisor?: { full_name?: string; employee_number?: string };
  company_name?: string;
  class_name?: string;
  category: FollowUpCategory;
  content: string;
  notes?: string;
  follow_up_plan?: string;
  status: FollowUpStatusType | string;
  created_by: number;
  creator_name?: string;
  created_by_user?: User;
  created_at: string;
  updated_at: string;
}
