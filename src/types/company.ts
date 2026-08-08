import { User } from "./auth";

export interface CompanyBranch {
  id: number;
  company_id: number;
  name: string;
  branch_name?: string;
  holiday_policy: "AllHolidays" | "NationalHolidaysOnly" | "NoHolidays";
  address?: string;
  latitude?: number;
  longitude?: number;
  geofence_radius?: number;
}

export interface Company {
  id: number;
  name: string;
  sector?: string;
  description?: string;
  address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  branches?: CompanyBranch[];
  student_quota?: number | null;
  quota_remaining?: number;
  partnership_status?: string;
  supervisors?: User[];
  categories?: { id: number; name: string }[];
  is_active?: boolean;
  created_at?: string;
}

export interface CompanySupervisor {
  id: number;
  user_id: number;
  full_name?: string;
  email?: string;
  username?: string;
  phone_number?: string | null;
  is_active?: boolean;
  user?: User;
  company_id: number;
  company?: Company;
  company_branches?: { id: number; name: string }[];
  company_branch_id?: number | null;
  company_branch?: CompanyBranch | null;
  position?: string;
  role?: {
    id: number;
    name: string;
  };
  created_at?: string;
  updated_at?: string;
}

export interface WorkSchedule {
  id: number;
  company_id: number;
  company_branch_id?: number;
  name: string;
  check_in_start: string;
  check_in_end: string;
  check_out_start: string;
  check_out_end: string;
  late_after?: string;
  is_active?: boolean;
  is_monday?: boolean | number;
  is_tuesday?: boolean | number;
  is_wednesday?: boolean | number;
  is_thursday?: boolean | number;
  is_friday?: boolean | number;
  is_saturday?: boolean | number;
  is_sunday?: boolean | number;
}

export interface Geofence {
  id: number;
  company_branch_id: number;
  name: string;
  latitude: number;
  longitude: number;
  radius_meter: number;
  is_active: boolean;
}

export interface BranchOverride {
  id: number;
  company_branch_id: number;
  start_date: string;
  end_date: string;
  override_type: string;
  description?: string;
  notes?: string;
  branch_name?: string;
  company_branch?: { name?: string };
}

export interface NationalHoliday {
  holiday_date: string;
  is_collective_leave: boolean;
  name: string;
}
