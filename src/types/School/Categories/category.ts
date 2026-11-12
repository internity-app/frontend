export interface Category {
  id: number;
  school_id?: number | null;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCategoryPayload {
  name: string;
  description?: string | null;
}

export interface UpdateCategoryPayload {
  name?: string;
  description?: string | null;
}

export interface MapCategoriesPayload {
  category_ids: number[];
}

export interface BulkMapCompanyCategoriesPayload extends MapCategoriesPayload {
  company_ids: number[];
}

export interface BulkMapMajorCategoriesPayload extends MapCategoriesPayload {
  major_ids: number[];
}
