export interface PublicCertificateSignature {
  signer_name: string | null;
  signer_nip: string | null;
  provider: string;
  signed_at: string | null;
  status: 'pending' | 'signed' | 'failed';
}

export interface PublicCertificate {
  certificate_number: string;
  is_valid: boolean;
  status: string;
  type: string;
  issue_date: string | null;
  final_score: number | null;
  predicate: string | null;
  student: { full_name: string; nisn: string; major: string; class: string };
  school: { id: number | null; name: string; npsn: string | null };
  company: { id: number | null; name: string };
  signatures: PublicCertificateSignature[];
}
