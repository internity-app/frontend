import { Company } from "./company";

export interface CompanyBranch {
  id: number;
  company_id: number;
  company?: Company | null;
  name: string;
  address?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  geofence_radius?: number | null;
  holiday_policy?: string | null;
  created_at?: string;
  updated_at?: string;
}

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

export interface BranchOverride {
  id: number;
  company_branch_id: number;
  branch_name: string;
  start_date: string;
  end_date: string;
  override_type: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreBranchCalendarOverridePayload {
  company_branch_id: number;
  start_date: string;
  end_date: string;
  override_type: string;
  notes?: string | null;
}
