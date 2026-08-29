import { User } from "../auth/user";
import { Major } from "./major";
import { ClassModel } from "./class";

export interface SchoolSupervisor {
  id: number;
  user_id: number;
  user: User;
  employee_number?: string;
  position?: string;
  created_at?: string;
  roles?: string[];
  full_name?: string;
  majors?: Major[];
  homeroom_class?: ClassModel;
}

export interface SchoolSupervisorPayload {
  employee_number?: string;
  position?: string;
  major_ids?: number[];
  class_ids?: number[];
}