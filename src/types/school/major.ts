import { User } from "@/types/global/user";

interface HeadOfMajor {
  id: number;
  full_name?: string;
  employee_number?: string;
}

export interface Major {
  id: number;
  name: string;
  code?: string;
  description?: string;
  head_of_major_id?: number | null;
  head_of_major?: HeadOfMajor | User | null;
  created_at?: string;
}

export interface MajorPayload {
  code: string;
  name: string;
  description?: string;
  head_of_major_id?: number | null;
}