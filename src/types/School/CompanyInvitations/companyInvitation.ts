export type CompanyInvitationStatus = 'Pending' | 'Sent' | 'Accepted' | 'Expired' | 'Cancelled';

export const COMPANY_INVITATION_STATUS_OPTIONS: Array<{ value: CompanyInvitationStatus; label: string }> = [
  { value: 'Pending', label: 'Menunggu Dikirim' },
  { value: 'Sent', label: 'Terkirim' },
  { value: 'Accepted', label: 'Diterima' },
  { value: 'Expired', label: 'Kedaluwarsa' },
  { value: 'Cancelled', label: 'Dibatalkan' },
];

export interface CompanyInvitation {
  id: number;
  company_id: number;
  company_name?: string | null;
  school_id: number;
  school_name?: string | null;
  email: string;
  status: CompanyInvitationStatus;
  sent_at: string | null;
  accepted_at: string | null;
  expires_at: string | null;
  is_expired: boolean;
  created_at: string | null;
}

export interface CompanyInvitationFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: CompanyInvitationStatus;
}

export interface DispatchCompanyInvitationsPayload {
  invitation_ids?: number[];
}

export interface DispatchCompanyInvitationsResult {
  queued_count: number;
}
