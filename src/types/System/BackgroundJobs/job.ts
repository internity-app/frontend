export type ExportStatus = 'processing' | 'completed' | 'failed';
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface ExportBatch {
  id: number;
  user_id: number;
  type: string;
  status: ExportStatus;
  total_rows: number;
  processed_rows: number;
  progress_percentage: number;
  total_records: number;
  processed_records: number;
  download_url: string | null;
  download_stream_url: string | null;
  error_message: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImportBatch {
  id: number;
  user_id: number;
  school_id: number | null;
  type: string;
  status: ImportStatus;
  total_rows: number;
  processed_rows: number;
  progress_percentage: number;
  success_count: number;
  skipped_count: number;
  failed_count: number;
  error_logs: Array<Record<string, unknown>>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrackedJob {
  id: number;
  type: 'export' | 'import';
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  title: string;
  details?: ExportBatch | ImportBatch;
  errorMessage?: string;
}
