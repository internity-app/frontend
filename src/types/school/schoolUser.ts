import { User, UserPayload } from "@/types/global/user";

export interface SchoolUser {
  id: number;
  user_id: number;
  user: User;
  nip?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SchoolUserPayload extends UserPayload {
  nip?: string | null;
  selected_class_id?: string | number;
  selected_major_id?: string | number;
  major_id?: string | number | null;
  class_id?: string | number | null;
}