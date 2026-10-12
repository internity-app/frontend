// Mirrors backend AssessmentTemplateResource (items: id, component_name, weight).
// maximum_score & display_order tidak disimpan oleh SchoolAssessmentTemplateService, jadi tidak dimodelkan.
export interface AssessmentTemplateItem {
  id: number;
  component_name: string;
  weight: number;
}

export interface AssessmentTemplate {
  id: number;
  name: string;
  major: { id: number; code: string; name: string } | null;
  items: AssessmentTemplateItem[];
  created_at: string | null;
}

export interface AssessmentTemplateFilters {
  page?: number;
  per_page?: number;
  search?: string;
  major_id?: number;
}

export interface AssessmentTemplateItemPayload {
  component_name: string;
  weight: number;
}

export interface AssessmentTemplatePayload {
  major_id?: number;
  name: string;
  items?: AssessmentTemplateItemPayload[];
}
