export type HolidayPolicy = 'AllHolidays' | 'NationalHolidaysOnly' | 'NoHolidays';

export const HOLIDAY_POLICY_OPTIONS: Array<{ value: HolidayPolicy }> = [
  { value: 'AllHolidays' },
  { value: 'NationalHolidaysOnly' },
  { value: 'NoHolidays' },
];

/**
 * Koordinat dikirim backend sebagai angka atau string desimal.
 */
export interface Branch {
  id: number;
  company_id: number;
  company: { id: number; name: string } | null;
  name: string;
  address: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  geofence_radius: number | null;
  holiday_policy: HolidayPolicy | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface BranchFilters {
  page?: number;
  per_page?: number;
  search?: string;
  company_id?: number;
}

export interface BranchPayload {
  company_id: number;
  name: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geofence_radius?: number | null;
  holiday_policy?: HolidayPolicy | null;
}

export type UpdateBranchPayload = Partial<BranchPayload>;

export type BranchFormPayload = Omit<BranchPayload, 'company_id'> & { company_id?: number };
