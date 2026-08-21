import { UserPayload } from "./user";

export interface SchoolUserPayload extends UserPayload {
  nip?: string | null;
  selected_class_id?: string | number;
  selected_major_id?: string | number;
  major_id?: string | number | null;
  class_id?: string | number | null;
}
