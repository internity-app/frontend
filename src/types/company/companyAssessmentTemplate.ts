interface CompanyAssessmentTemplateItem {
  id: number;
  component_name: string;
  weight: number;
  maximum_score: number | null;
  display_order: number | null;
}

export interface CompanyAssessmentTemplate {
  id: number;
  name: string;
  company: { id: number; name: string } | null;
  major: { id: number; code: string; name: string } | null;
  items: CompanyAssessmentTemplateItem[];
  created_at: string | null;
}

export interface CompanyAssessmentTemplatePayload {
  name: string;
  company_id: number;
  items: { component_name: string; weight: number }[];
}
