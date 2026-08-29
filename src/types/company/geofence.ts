export interface Geofence {
  id: number;
  company_branch_id: number;
  company_branch?: {
    id: number;
    name: string;
  } | null;
  name: string | null;
  latitude: number;
  longitude: number;
  radius_meter: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface GeofencePayload {
  company_branch_id: number;
  name?: string | null;
  latitude: number;
  longitude: number;
  radius_meter: number;
  is_active?: boolean;
}