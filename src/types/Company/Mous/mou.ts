import type { Mou } from '@/types/School/Mous/mou';

export interface CompanyMou extends Mou {
  school?: { id: number; name: string } | null;
}

export interface CompanyMouFilters {
  page?: number;
  per_page?: number;
  school_id?: number;
}
