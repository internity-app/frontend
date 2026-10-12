/** Mengikuti AssessmentTemplateResource (item: component_name, weight; maximum_score & display_order selalu null untuk template perusahaan). */
export interface CompanyAssessmentTemplateItem {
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
  items: CompanyAssessmentTemplateItem[];
  created_at: string | null;
}

export interface CompanyAssessmentTemplateFilters {
  page?: number;
  per_page?: number;
  search?: string;
  company_id?: number;
}

export interface CompanyAssessmentTemplateItemPayload {
  component_name: string;
  weight: number;
}

/** StoreCompanyAssessmentTemplateRequest: company_id & name wajib, items opsional (total bobot harus 100). */
export interface CompanyAssessmentTemplatePayload {
  company_id: number;
  name: string;
  items?: CompanyAssessmentTemplateItemPayload[];
}

/** UpdateCompanyAssessmentTemplateRequest: seluruh field opsional. */
export type UpdateCompanyAssessmentTemplatePayload = Partial<CompanyAssessmentTemplatePayload>;
