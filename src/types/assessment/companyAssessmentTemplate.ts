import { Company } from "../company/company";

export interface CompanyAssessmentTemplateItem {
  id: number;
  company_assessment_template_id?: number;
  component_name?: string;
  weight: number;
}

export interface CompanyAssessmentTemplate {
  id: number;
  name: string;
  company_id?: number | null;
  company?: Company | null;
  items?: CompanyAssessmentTemplateItem[];
  created_at?: string;
  updated_at?: string;
}

export interface CompanyAssessmentTemplatePayload {
  name: string;
  company_id: number;
  items: { component_name: string; weight: number }[];
}