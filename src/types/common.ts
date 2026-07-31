export interface PaginatedMeta {
  current_page: number;
  from?: number | null;
  last_page: number;
  per_page: number;
  to?: number | null;
  total: number;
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
  file_url?: string;
  original_name?: string;
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>;
