/** CompanyInvitationService::verifyInvitationToken */
export interface CompanyInvitationInfo {
  token: string;
  email: string;
  company_name: string | null;
  company_quota: number | null;
  school_name: string | null;
  expires_at: string | null;
}

/** ActivateCompanyRequest */
export interface ActivateCompanyPayload {
  password: string;
  password_confirmation: string;
  pic_name: string;
  position?: string | null;
  phone?: string | null;
}

/** CompanyInvitationService::activateCompany. `token` adalah token Sanctum sekali pakai; sesi web tetap dimulai lewat login. */
export interface ActivateCompanyResult {
  user: { id: number; username: string; full_name: string; email: string };
  company: { id: number; name: string; status: string | null };
  token: string;
}
