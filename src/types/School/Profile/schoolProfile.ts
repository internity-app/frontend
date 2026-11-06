/** Zona waktu Indonesia yang ditawarkan; `key` menunjuk label di `ui.timezone`. */
export const SCHOOL_TIMEZONES = [
  { value: 'Asia/Jakarta', key: 'wib' },
  { value: 'Asia/Makassar', key: 'wita' },
  { value: 'Asia/Jayapura', key: 'wit' },
] as const;

export const SCHOOL_DEFAULT_TIMEZONE = 'Asia/Jakarta';

export interface SchoolProfile {
  id: number;
  npsn: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number;
  timezone: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateSchoolProfilePayload {
  npsn: string;
  name: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geofence_radius?: number | null;
  timezone?: string;
}
