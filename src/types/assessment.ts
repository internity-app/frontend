import { Major } from "./school";
import { InternshipPlacement } from "./placement";
import { Company } from "./company";

export interface AssessmentTemplateItem {
  id: number;
  school_assessment_template_id?: number;
  company_assessment_template_id?: number;
  aspect?: string;
  component_name?: string;
  name?: string;
  weight: number;
}

export interface AssessmentTemplate {
  id: number;
  name: string;
  major_id?: number | null;
  major?: Major | null;
  company_id?: number | null;
  company?: Company | null;
  items?: AssessmentTemplateItem[];
  created_at?: string;
  updated_at?: string;
}

export interface SchoolAssessmentScore {
  id: number;
  school_assessment_id: number;
  school_assessment_template_item_id: number;
  score: number;
  component_name?: string;
  weight?: number;
  notes?: string;
  template_item?: { aspect?: string; component_name?: string; name?: string; weight?: number };
}

export interface SchoolAssessment {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  school_assessment_template_id: number;
  school_assessment_template?: AssessmentTemplate;
  total_score: number;
  final_score?: number;
  notes?: string;
  scores?: SchoolAssessmentScore[];
  created_at?: string;
}

export interface CompanyAssessmentScore {
  id: number;
  company_assessment_id: number;
  company_assessment_template_item_id: number;
  score: number;
  component_name?: string;
  weight?: number;
  template_item?: { aspect?: string; component_name?: string; name?: string; weight?: number };
  company_assessment_template_item?: { aspect?: string; component_name?: string; name?: string; weight?: number };
}

export interface CompanyAssessment {
  id: number;
  internship_placement_id: number;
  company_assessment_template_id: number;
  total_score: number;
  student_name?: string;
  student_number?: string;
  template_name?: string;
  internship_placement?: InternshipPlacement;
  company_assessment_template?: AssessmentTemplate;
  student?: { full_name?: string; student_number?: string };
  scores?: CompanyAssessmentScore[];
  created_at?: string;
}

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

