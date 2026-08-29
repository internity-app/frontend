import { Major } from "../school/major";

export interface SchoolAssessmentTemplateItem {
  id: number;
  school_assessment_template_id?: number;
  component_name?: string;
  weight: number;
}

export interface SchoolAssessmentTemplate {
  id: number;
  name: string;
  major_id?: number | null;
  major?: Major | null;
  items?: SchoolAssessmentTemplateItem[];
  created_at?: string;
  updated_at?: string;
}

export interface SchoolAssessmentTemplatePayload {
  name: string;
  major_id: number;
  items: { component_name: string; weight: number }[];
}