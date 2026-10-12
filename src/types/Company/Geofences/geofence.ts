/** Mengikuti GeofenceResource. Koordinat dikirim backend sebagai angka atau string desimal. */
export interface Geofence {
  id: number;
  company_branch_id: number;
  company_branch: { id: number; name: string } | null;
  name: string | null;
  latitude: number | string;
  longitude: number | string;
  radius_meter: number;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface GeofenceFilters {
  page?: number;
  per_page?: number;
  search?: string;
  company_branch_id?: number;
}

/** StoreGeofenceRequest: cabang, koordinat, dan radius wajib; nama dan status opsional. */
export interface GeofencePayload {
  company_branch_id: number;
  name?: string | null;
  latitude: number;
  longitude: number;
  radius_meter: number;
  is_active?: boolean;
}

/** UpdateGeofenceRequest: seluruh field opsional. */
export type UpdateGeofencePayload = Partial<GeofencePayload>;
