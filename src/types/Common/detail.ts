export type DetailStepStatus = 'done' | 'current' | 'pending' | 'rejected';

export interface DetailStep {
  key: string | number;
  title: string;
  description?: string | null;
  meta?: string | null;
  status: DetailStepStatus;
}

export type DetailCalloutVariant = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export type DetailColumns = 1 | 2 | 3 | 4;
