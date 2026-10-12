export interface SchoolProfile {
  id: number;
  npsn: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number;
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
}
