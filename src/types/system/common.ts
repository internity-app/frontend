export interface PaginatedMeta {
  current_page: number;
  from?: number | null;
  last_page: number;
  per_page: number;
  to?: number | null;
  total: number;
  next_cursor?: string | null;
  prev_cursor?: string | null;
}

export type PaginationMeta = PaginatedMeta;

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiEnvelope<T = unknown> {
  status: "success" | "error";
  message?: string;
  data: T;
  meta?: PaginatedMeta;
  errors?: Record<string, string[]>;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  status: "error";
  message: string;
  errors?: Record<string, string[]>;
}

export interface FileEntry {
  id: number;
  file_name: string;
  file_path: string;
  file_size?: number | null;
  file_url?: string;
  url?: string;
  original_name?: string;
  mime_type?: string | null;
}

export interface QueryParams {
  page?: number;
  per_page?: number;
  search?: string;
  format?: string;
  status?: string;
  category?: string;
  company_id?: number | string;
  internship_period_id?: number | string;
  school_supervisor_id?: number | string;
  role_id?: number | string;
  major_id?: number | string;
  date?: string;
  start_date?: string;
  end_date?: string;
  user_id?: number | string;
  type?: string;
  target_role?: string;
  class_id?: number | string;
  report_status?: string;
  role_type?: string;
  [key: string]: string | number | boolean | string[] | null | undefined;
}
