import { User } from "../auth/user";
import { CompanyBranch } from "./companyBranch";
import { Company } from "./company";

export interface CompanySupervisor {
  id: number;
  user_id: number;
  company_id: number;
  position: string;
  user: User;
  company?: Company;
  company_branches?: CompanyBranch[];
  full_name?: string;
  username?: string;
  email?: string;
  phone_number?: string | null;
  role?: { name: string };
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CompanySupervisorPayload {
  username?: string;
  full_name?: string;
  email?: string;
  password?: string;
  company_id?: number;
  company_branch_ids?: number[];
  position?: string;
  phone?: string;
}