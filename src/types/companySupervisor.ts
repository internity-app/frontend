import { User } from "./user";
import { Company } from "./company";
import { CompanyBranch } from "./companyBranch";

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

export interface CompanySupervisorPayload {
  company_id?: number;
  full_name: string;
  username: string;
  email: string;
  password?: string;
  position?: string;
  phone?: string;
  company_branch_ids: number[];
}
