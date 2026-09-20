import { User } from "@/types/global/user";
import { Major } from "@/types/school/major";
import { ClassModel } from "@/types/school/class";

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