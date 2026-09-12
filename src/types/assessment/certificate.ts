import { InternshipPlacement } from "../placement/placement";

export interface DigitalSignature {
  id: number;
  signer_name?: string;
  signer_nip?: string;
  provider?: string;
  signature_hash?: string;
  signed_at?: string;
  status?: string;
  user_id?: number;
  signature_file_id?: number;
  created_at?: string;
}

export interface CertificateFile {
  id: number | null;
  file_path?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  name?: string | null;
  url?: string | null;
  size?: number | null;
}

export interface Certificate {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  type?: "School" | "Company" | string;
  certificate_number?: string | null;
  issue_date?: string | null;
  final_score?: number | null;
  predicate?: string | null;
  file?: CertificateFile | null;
  status: "Draft" | "Signed" | "Issued" | "Revoked" | "Active" | string;
  digital_signatures?: DigitalSignature[];
  created_at?: string;
  updated_at?: string;

  // Legacy/optional fallback fields for back-compatibility with other certificate pages
  student?: { full_name?: string; student_number?: string; class?: { name?: string; major?: { name?: string } } };
  student_name?: string;
  pdf_path?: string;
  signature_path?: string | null;
  signed_at?: string | null;
  placement_detail?: InternshipPlacement;
}

export interface CertificatePayload {
  internship_placement_id: number;
  certificate_number?: string;
  issue_date?: string;
  type?: string;
}

export type CompanyCertificate = Certificate;
export type SchoolCertificate = Certificate;