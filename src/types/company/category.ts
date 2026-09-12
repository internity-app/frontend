export interface Category {
  id: number;
  name: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCategoryPayload {
  name: string;
  description?: string;
}

export interface UpdateCategoryPayload {
  name?: string;
  description?: string;
}

export interface MapMajorCategoryPayload {
  category_ids: number[];
}

export interface MapCompanyCategoryPayload {
  category_ids: number[];
}
