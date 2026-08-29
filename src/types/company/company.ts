import { CompanyBranch } from "./companyBranch";
import { CompanySupervisor } from "./companySupervisor";

export interface Company {
  id: number;
  name: string;
  email: string | null;
  website: string | null;
  student_quota: number;
  partnership_status: string;
  admin_supervisor_id: number | null;
  admin_supervisor?: CompanySupervisor | null;
  branches?: CompanyBranch[];
  created_at?: string;
}

export interface CompanyPayload {
  name: string;
  email?: string | null;
  website?: string | null;
  student_quota?: number;
  partnership_status?: string;
}