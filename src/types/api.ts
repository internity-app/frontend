export interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  status: 'success' | 'error';
  message: string;
  errors?: Record<string, string[]>;
}

export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  path: string;
  per_page: number;
  to: number | null;
  total: number;
}

export interface DownloadedFile {
  blob: Blob;
  filename: string;
}

export interface ApiPaginationResponse<T> {
  data: T[];
  links: PaginationLinks;
  meta: PaginationMeta;
}
