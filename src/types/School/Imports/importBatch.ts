export type ImportBatchStatus = 'pending' | 'processing' | 'completed' | 'failed';

/** Backend (ImportBatchService::appendErrorLog) menyimpan satu pesan per baris: { row, error }. */
export interface ImportBatchError {
  row: number;
  error: string;
}

/** Nilai type pada t_import_batches (enum ImportType di backend). */
export type ImportBatchType = 'students' | 'placements' | 'companies';

export interface ImportBatch {
  id: number;
  user_id: number;
  school_id: number | null;
  type: string;
  status: ImportBatchStatus;
  total_rows: number;
  processed_rows: number;
  progress_percentage: number;
  success_count: number;
  skipped_count: number;
  failed_count: number;
  error_logs: ImportBatchError[] | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImportBatchFilters {
  type?: ImportBatchType | 'all';
  status?: ImportBatchStatus | 'all';
  page?: number;
  per_page?: number;
}
