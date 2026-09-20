import { Company } from "@/types/company/company";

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

