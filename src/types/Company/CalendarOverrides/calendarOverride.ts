export type OverrideType = 'Holiday' | 'Workday';

export const OVERRIDE_TYPE_OPTIONS: Array<{ value: OverrideType; label: string; description: string }> = [
  { value: 'Holiday', label: 'Hari Libur', description: 'Cabang libur pada rentang tanggal ini.' },
  { value: 'Workday', label: 'Hari Kerja Pengganti', description: 'Cabang tetap masuk pada rentang tanggal ini, meski bertepatan dengan hari libur.' },
];

/** Mengikuti BranchCalendarOverrideResource. */
export interface CalendarOverride {
  id: number;
  company_branch_id: number;
  branch_name: string | null;
  start_date: string;
  end_date: string;
  override_type: OverrideType;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

/** Filter index: company_id, company_branch_id, override_type, per_page. */
export interface CalendarOverrideFilters {
  page?: number;
  per_page?: number;
  company_id?: number;
  company_branch_id?: number;
  override_type?: OverrideType;
}

/** StoreBranchCalendarOverrideRequest: seluruh field wajib kecuali notes. */
export interface CalendarOverridePayload {
  company_branch_id: number;
  start_date: string;
  end_date: string;
  override_type: OverrideType;
  notes?: string | null;
}

/** UpdateBranchCalendarOverrideRequest: seluruh field opsional. */
export type UpdateCalendarOverridePayload = Partial<CalendarOverridePayload>;
