interface SchoolAssessmentTemplateItem {
  id: number;
  component_name: string;
  weight: number;
  maximum_score: number | null;
  display_order: number | null;
}

export interface SchoolAssessmentTemplate {
  id: number;
  name: string;
  major: { id: number; code: string; name: string } | null;
  company: { id: number; name: string } | null;
  items: SchoolAssessmentTemplateItem[];
  created_at: string | null;
}

export interface SchoolAssessmentTemplatePayload {
  name: string;
  major_id: number;
  items: { component_name: string; weight: number }[];
}
