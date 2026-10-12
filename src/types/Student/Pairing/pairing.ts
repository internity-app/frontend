/** StudentPairingService::generatePairingToken / getActivePairingToken (berlaku 7 hari, sekali pakai). */
export interface StudentPairingToken {
  token: string;
  short_code: string;
  expires_at: string;
  // Dibangun backend dari APP_URL; frontend memakai rute /pair/{kode} miliknya sendiri
  pairing_url: string;
  qr_data: string;
}

/** GuardianResource (wali yang sudah terhubung dengan siswa). */
export interface ConnectedGuardian {
  id: number;
  user_id: number;
  relationship: string | null;
  address: string | null;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone_number: string | null;
  is_active: boolean;
  students_count: number;
  created_at: string | null;
}
