export interface ImportBatchError {
  row: number;
  error: string;
}

export interface ImportBatch {
  id: number;
  user_id: number;
  school_id: number;
  type: string;
  status: "pending" | "processing" | "completed" | "failed" | string;
  total_rows: number;
  processed_rows: number;
  success_count: number;
  skipped_count: number;
  failed_count: number;
  error_logs?: ImportBatchError[];
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
