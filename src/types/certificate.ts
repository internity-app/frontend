import { InternshipPlacement } from "./placement";
import { FileEntry } from "./common";

export interface Certificate {
  id: number;
  certificate_number?: string;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  placement_detail?: InternshipPlacement;
  student?: { full_name?: string; student_number?: string; class?: { name?: string; major?: { name?: string } } };
  issue_date?: string;
  status: "Draft" | "Signed" | "Issued" | "Revoked" | "Active" | string;
  pdf_path?: string;
  signature_path?: string | null;
  signed_at?: string | null;
  file?: FileEntry | string | null;
  student_name?: string;
  final_score?: number | null;
  predicate?: string;
  created_at?: string;
}

export interface DigitalSignature {
  id: number;
  user_id: number;
  signature_file_id: number;
  signature_file?: FileEntry;
  created_at?: string;
}
