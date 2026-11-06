import type { BadgeVariants } from '@/components/ui/badge';

export type ImportBatchStatus = 'pending' | 'processing' | 'completed' | 'failed';

export const IMPORT_BATCH_STATUS_VARIANTS: Record<ImportBatchStatus, BadgeVariants['variant']> = {
  pending: 'warning',
  processing: 'teal',
  completed: 'success',
  failed: 'destructive',
};

export interface ImportBatchError {
  row: number;
  error: string;
}

export interface ImportBatchSkipped {
  row: number;
  reason: string;
}

export type ImportErrorFormat = 'csv' | 'xlsx';

export type ImportBatchType ='students' | 'school_users' | 'companies';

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
  skipped_logs: ImportBatchSkipped[] | null;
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
