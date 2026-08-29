export interface ImportErrorLog {
  row: number;
  error: string;
}

export interface ImportBatchItem {
  id: number;
  user_id: number;
  type: string;
  status: "pending" | "processing" | "completed" | "failed" | string;
  total_rows: number;
  processed_rows: number;
  success_count: number;
  failed_count: number;
  error_logs: Array<ImportErrorLog>;
  file_path: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface ImportBatchPayload {
  file: File;
  type: string;
}