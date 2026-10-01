import { SchoolAssessment } from "@/types/school/schoolAssessment";
import { CompanyAssessment } from "@/types/company/companyAssessment";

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
  student: {
    id: number;
    nis: string | null;
    name: string | null;
    class: string | null;
    major: string | null;
    major_code: string | null;
  } | null;
  company: { id: number; name: string } | null;
  company_branch: { id: number; name: string } | null;
  school_supervisor: { id: number; name: string | null } | null;
  school_score: number | null;
  company_score: number | null;
  final_score: number | null;
  predicate: string | null;
  status: string | null;
  evaluation_status: string | null;
  school_assessment: SchoolAssessment | null;
  company_assessment: CompanyAssessment | null;
}

export interface SubmitAssessmentPayload {
  internship_placement_id: number;
}
