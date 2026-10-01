export interface CompanySupervisor {
  id: number;
  user_id: number;
  company_id: number;
  position: string;
  company_branches: { id: number; name: string }[];
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone_number: string | null;
  role: { id: number; name: string } | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}
