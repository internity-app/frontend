export interface TrashedFileUploader {
  id: number;
  full_name: string;
}

export interface TrashedFile {
  id: number;
  original_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  category?: string;
  document_type?: string;
  uploader: TrashedFileUploader | null;
  deleted_at: string;
  days_remaining: number;
  auto_purge_at: string | null;
}

export interface FileTrashFilters {
  search?: string;
  category?: string | 'all';
  document_type?: string | 'all';
  page?: number;
  per_page?: number;
}
