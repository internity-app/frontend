export type HolidayPolicy = 'AllHolidays' | 'NationalHolidaysOnly' | 'NoHolidays';

export const HOLIDAY_POLICY_OPTIONS: Array<{ value: HolidayPolicy; label: string; description: string }> = [
  { value: 'AllHolidays', label: 'Semua Hari Libur', description: 'Libur nasional dan hari libur khusus cabang.' },
  { value: 'NationalHolidaysOnly', label: 'Libur Nasional Saja', description: 'Hanya hari libur nasional.' },
  { value: 'NoHolidays', label: 'Tanpa Libur', description: 'Tidak ada hari libur otomatis.' },
];

/** Mengikuti CompanyBranchResource. Koordinat dikirim backend sebagai angka atau string desimal. */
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

/** StoreCompanyBranchRequest: company_id dan name wajib, lainnya opsional. */
export interface BranchPayload {
  company_id: number;
  name: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geofence_radius?: number | null;
  holiday_policy?: HolidayPolicy | null;
}

/** UpdateCompanyBranchRequest: seluruh field opsional. */
export type UpdateBranchPayload = Partial<BranchPayload>;
