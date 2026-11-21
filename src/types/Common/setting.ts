export type SettingKey =
  | 'leave_void_min_worked_minutes'
  | 'attendance_checkout_grace_hours'
  | 'assessment_window_days_before_end'
  | 'trash_retention_days'
  | 'daily_report_backdate_grace_days'
  | 'guidance_backdate_grace_days'
  | 'feedback_response_edit_grace_minutes';

export type SettingScope = 'all' | 'school';
export type SettingUnit = 'minutes' | 'hours' | 'days';

export interface SettingDefinition {
  key: SettingKey;
  scope: SettingScope;
  min: number;
  max: number;
  defaultValue: number;
  unit: SettingUnit;
}

export const SETTING_DEFINITIONS: readonly SettingDefinition[] = [
  {
    key: 'leave_void_min_worked_minutes',
    scope: 'school',
    min: 1,
    max: 1440,
    defaultValue: 240,
    unit: 'minutes',
  },
  {
    key: 'attendance_checkout_grace_hours',
    scope: 'school',
    min: 0,
    max: 24,
    defaultValue: 2,
    unit: 'hours',
  },
  {
    key: 'assessment_window_days_before_end',
    scope: 'school',
    min: 0,
    max: 90,
    defaultValue: 14,
    unit: 'days',
  },
  {
    key: 'trash_retention_days',
    scope: 'all',
    min: 1,
    max: 365,
    defaultValue: 30,
    unit: 'days',
  },
  {
    key: 'daily_report_backdate_grace_days',
    scope: 'school',
    min: 0,
    max: 30,
    defaultValue: 7,
    unit: 'days',
  },
  {
    key: 'guidance_backdate_grace_days',
    scope: 'school',
    min: 0,
    max: 30,
    defaultValue: 7,
    unit: 'days',
  },
  {
    key: 'feedback_response_edit_grace_minutes',
    scope: 'school',
    min: 0,
    max: 1440,
    defaultValue: 15,
    unit: 'minutes',
  },
] as const;

export interface PlatformSetting {
  id: number;
  key: SettingKey;
  value: number;
  description: string | null;
  updated_at: string | null;
}

export interface SchoolSetting {
  id: number;
  school_id: number;
  key: SettingKey;
  value: number;
  description: string | null;
  updated_at: string | null;
}

export interface UpdateSettingPayload {
  value: number;
  description?: string | null;
}
