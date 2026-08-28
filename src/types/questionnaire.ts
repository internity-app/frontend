import { Company } from "./company";
import { Student } from "./student";

export interface QuestionnaireQuestion {
  id: number;
  question: string;
  question_type: "Options" | "Essay" | "Scale";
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
  question: string;
  question_type: "Options" | "Essay" | "Scale";
  options: string[] | null;
  is_required: boolean;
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

export interface QuestionnairePayload {
  title: string;
  is_active: boolean;
  company_id?: number | string;
  questions: {
    question: string;
    question_type: "Options" | "Essay" | "Scale";
    options: string[] | null;
    is_required: boolean;
    display_order?: number;
  }[];
}

export interface SubmitQuestionnairePayload {
  company_questionnaire_id: number;
  internship_placement_id: number;
  answers: {
    question_id: number;
    answer_text: string;
  }[];
}
