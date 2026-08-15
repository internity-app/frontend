import { Student } from "./student";

export interface Guardian {
  id: number;
  user_id: number;
  relationship?: string;
  address?: string;
  created_at?: string;
  updated_at?: string;

  // Root fields from API
  username: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  is_active?: boolean;
  students_count?: number;

  // Relations
  students?: Student[];
}

export interface GuardianPayload {
  username?: string;
  full_name?: string;
  email?: string;
  phone_number?: string;
  password?: string;
  relationship?: string;
  address?: string;
  is_active?: boolean;
}
