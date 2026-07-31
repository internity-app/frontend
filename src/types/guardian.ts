import { User } from "./auth";
import { Student } from "./student";

export interface Guardian {
  id: number;
  user_id: number;
  full_name?: string;
  email?: string;
  phone_number?: string;
  relationship?: string;
  address?: string;
  created_at?: string;
  updated_at?: string;

  // Relations
  user?: User;
  students?: Student[];
  students_count?: number;
}

export interface CreateGuardianPayload {
  username: string;
  full_name: string;
  email: string;
  phone_number?: string;
  password?: string;
  relationship?: string;
  address?: string;
}

export interface UpdateGuardianPayload {
  full_name?: string;
  email?: string;
  phone_number?: string;
  password?: string;
  relationship?: string;
  address?: string;
}
