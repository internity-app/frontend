import { CompanyBranch } from "@/types/company/companyBranch";

export interface UserProfile {
  type?: string;
  nip?: string | null;
  class_id?: number | null;
  major_id?: number | null;
  class_name?: string | null;
  major_name?: string | null;
  company_id?: number | null;
  company_name?: string | null;
  company?: import("../company/company").Company | null;
  guardian?: import("../school/guardian").Guardian | null;
  guardian_id?: number | null;
  guardian_name?: string | null;
  nis?: string | null;
  status?: string | null;
  position?: string | null;
  relationship?: string | null;
  address?: string | null;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  password?: string;
  phone_number?: string | null;
  avatar: string | null;
  roles: (string | import("../system/role").Role)[];
  permissions: string[];
  role_name?: string | null;
  role_types?: string[];
  role_type?: string;
  is_active?: boolean;
  locale?: "id" | "en";
  position?: string;
  employee_number?: string;
  company_branches?: CompanyBranch[];
  company_id?: number | null;
  company?: import("../company/company").Company | null;
  profile?: UserProfile | null;
  signature?: import("../system/common").FileEntry;
  company_supervisor?: import("../company/companySupervisor").CompanySupervisor | null;
  company_supervisor_id?: number | null;
  school_supervisor?: import("../school/schoolSupervisor").SchoolSupervisor | null;
  signature_file_id?: number | null;
  created_at?: string;
  last_login_at?: string | null;
  guardian?: import("../school/guardian").Guardian | null;
  user?: User;
}

export interface UserPayload {
  username?: string;
  full_name?: string;
  email?: string;
  password?: string;
  password_confirmation?: string;
  phone_number?: string | null;
  roles?: string[] | number[];
  role_ids?: number[];
  company_id?: number | null;
  company_branch_ids?: number[] | null;
  position?: string | null;
  is_active?: boolean;
  avatar?: string | null;
  nis?: string | null;
  nip?: string | null;
  class_id?: number | string | null;
  major_id?: number | string | null;
  guardian_id?: number | null;
  status?: string | null;
  relationship?: string | null;
  address?: string | null;
}
