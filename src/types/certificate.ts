import { InternshipPlacement } from "./placement";
import { FileEntry } from "./common";

export interface BaseCertificate {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  type?: string;
  certificate_number?: string | null;
  issue_date?: string | null;
  final_score?: number | null;
  predicate?: string | null;
  file?: {
    id: number | null;
    name: string | null;
    url: string | null;
    size: number | null;
  } | null;
  status: "Draft" | "Signed" | "Issued" | "Revoked" | "Active" | string;
  digital_signatures?: DigitalSignature[];
  created_at?: string;
}

export type CompanyCertificate = BaseCertificate;

export interface SchoolCertificate extends BaseCertificate {
  placement_detail?: InternshipPlacement;
  student?: { full_name?: string; student_number?: string; class?: { name?: string; major?: { name?: string } } };
  pdf_path?: string;
  signature_path?: string | null;
  signed_at?: string | null;
  student_name?: string;
}

export type Certificate = SchoolCertificate | CompanyCertificate;

export interface DigitalSignature {
  id: number;
  user_id: number;
  signature_file_id: number;
  signature_file?: FileEntry;
  created_at?: string;
}
