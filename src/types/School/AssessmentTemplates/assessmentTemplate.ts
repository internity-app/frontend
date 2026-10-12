/**
 * maximum_score dan display_order tidak disimpan backend untuk template sekolah, jadi tidak dimodelkan.
 */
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
