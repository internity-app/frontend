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

/** Bentuk berkas dari `FileAttachmentResource` backend; `file_path` berisi URL yang bisa dibuka. */
export interface FileAttachment {
  id: number;
  file_path: string | null;
  file_name: string | null;
  mime_type?: string | null;
  file_size?: number | null;
}

export interface DownloadedFile {
  blob: Blob;
  filename: string;
}

export type FileFormat = 'xlsx' | 'csv' | 'pdf';

export type ImportFileFormat = Extract<FileFormat, 'xlsx' | 'csv'>;

export type ReportExportFormat = Extract<FileFormat, 'xlsx' | 'pdf'>;

export interface BulkSkippedItem {
  id: number;
  reason: string;
}

export interface BulkResult {
  processed_count: number;
  processed_ids: number[];
  skipped: BulkSkippedItem[];
}

export type BulkEntity =
  | 'placement'
  | 'certificate'
  | 'guidanceEntry'
  | 'attendance'
  | 'dailyReport'
  | 'leave'
  | 'company'
  | 'major'
  | 'user'
  | 'invitation'
  | 'announcement';

export interface ApiPaginationResponse<T> {
  data: T[];
  links: PaginationLinks;
  meta: PaginationMeta;
}
