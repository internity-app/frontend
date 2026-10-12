/** Mengikuti CompanySupervisorResource. Telepon dibaca sebagai `phone_number`, tetapi ditulis sebagai `phone`. */
export interface Supervisor {
  id: number;
  company_id: number | null;
  company_branches: Array<{ id: number; name: string }>;
  user_id: number;
  username: string | null;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  is_active: boolean;
  position: string | null;
  role: { id: number; name: string } | null;
  created_at: string | null;
  updated_at: string | null;
}

// CompanySupervisorController::index meneruskan search; company_id wajib bagi super admin (akun perusahaan otomatis dari akun).
export interface SupervisorFilters {
  page?: number;
  per_page?: number;
  search?: string;
  company_id?: number;
}

/** StoreCompanySupervisorRequest */
export interface SupervisorPayload {
  company_id?: number;
  full_name: string;
  username: string;
  email: string;
  password: string;
  position?: string | null;
  phone?: string | null;
  company_branch_ids: number[];
}

/** UpdateCompanySupervisorRequest: seluruh field opsional (password hanya dikirim bila diganti). */
export type UpdateSupervisorPayload = Partial<SupervisorPayload>;
