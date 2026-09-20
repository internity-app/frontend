import { User } from "@/types/global/user";
import { CompanyBranch } from "@/types/company/companyBranch";
import { Company } from "@/types/company/company";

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

