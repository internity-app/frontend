export type OverrideType = 'Holiday' | 'Workday';

export const OVERRIDE_TYPE_OPTIONS: Array<{ value: OverrideType }> = [
  { value: 'Holiday' },
  { value: 'Workday' },
];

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

export interface CalendarOverrideFilters {
  page?: number;
  per_page?: number;
  company_id?: number;
  company_branch_id?: number;
  override_type?: OverrideType;
}

export interface CalendarOverridePayload {
  company_branch_id: number;
  start_date: string;
  end_date: string;
  override_type: OverrideType;
  notes?: string | null;
}

export type UpdateCalendarOverridePayload = Partial<CalendarOverridePayload>;
