import { SchoolAssessment } from "./school-assessment";
import { CompanyAssessment } from "./company-assessment";

export interface GradeRule {
  id: number;
  min_score: number;
  max_score: number;
  predicate: string;
  description?: string;
}

export interface AssessmentRecap {
  internship_placement_id: number;
  student: {
    id: number;
    name: string;
    nis: string;
  };
  class: {
    id: number;
    name: string;
    major: string;
  };
  company: {
    id: number;
    name: string;
  };
  school_score: number | null;
  company_score: number | null;
  final_score: number | null;
  predicate: string | null;
}

export interface AssessmentReport {
  id: number;
  is_complete: boolean;
  final_score: number | null;
  predicate: string | null;
  school_assessment?: SchoolAssessment | null;
  company_assessment?: CompanyAssessment | null;
}

export interface SubmitAssessmentPayload {
  internship_placement_id: number;
}
