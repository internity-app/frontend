import { Company } from "@/types/company/company";
import { Student } from "@/types/school/student";

export interface QuestionnaireQuestion {
  id: number;
  question: string;
  question_type: "Options" | "Essay" | "Scale";
  options?: string[];
  is_required?: boolean;
}

export interface CompanyQuestionnaireQuestion {
  id?: number;
  question: string;
  question_type: "Options" | "Essay" | "Scale";
  options: string[] | null;
  is_required: boolean;
  display_order?: number;
}

interface CompanyQuestionnaireAnswer {
  id: number;
  response_id: number;
  question_id: number;
  question?: string;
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

export interface CompanyQuestionnaire {
  id: number;
  company_id: number;
  company?: Company;
  title: string;
  is_active: boolean;
  is_submitted?: boolean;
  submitted_response?: {
    id: number;
    internship_placement_id: number;
    answers: { question_id: number; answer_text: string }[];
  } | null;
  questions?: CompanyQuestionnaireQuestion[];
  created_at?: string;
}

export interface QuestionnairePayload {
  title?: string;
  is_active?: boolean;
  company_id?: number | string;
  questions?: {
    question_text: string;
    type: "Options" | "Essay" | "Scale";
    options: string[] | null;
    is_required: boolean;
    display_order?: number;
  }[];
  company_questionnaire_id?: number;
  internship_placement_id?: number;
  answers?: {
    question_id: number;
    answer_text: string;
  }[];
}
export type SubmitQuestionnairePayload = QuestionnairePayload;