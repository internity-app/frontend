/** Respons GET v1/pairing/{kode} (publik). */
export interface PairingPreview {
  student_name: string;
  class_name: string | null;
  school_name: string | null;
  is_valid: boolean;
}

export interface ClaimPairingPayload {
  code: string;
}

/** Respons POST v1/guardian/pair-student. */
export interface ClaimPairingResult {
  student_id: number;
  student_name: string;
  class_name: string | null;
  school_name: string | null;
  verified_at: string;
}
