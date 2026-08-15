import { UserPayload } from "./user";

export interface SchoolUserPayload extends UserPayload {
  nip?: string;
  selected_class_id?: string | number;
  selected_major_id?: string | number;
  major_id?: string | number;
  class_id?: string | number;
}
