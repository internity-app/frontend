import { Major } from "./school";
import { Company } from "./company";

export interface Category {
  id: number;
  slug?: string;
  name: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;

  // Relations
  majors?: Major[];
  companies?: Company[];
  majors_count?: number;
  companies_count?: number;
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
